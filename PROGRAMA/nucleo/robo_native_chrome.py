"""ROBOFICINA WinForms chrome, adapted from locally installed mature Mesa3D. No Python API is exposed to the page."""
MIN_WINDOW = (1180, 700)
DEFAULT_WINDOW = (1400, 900)
TITLE_HEIGHT = 36
CORNER_RADIUS = 12
MODE_BUTTONS = ()
NATIVE_BUTTON_WIDTH = 44

def title_strip_width(scale=1):
    """Logical mode group plus the three standard window controls; no extra row."""
    if scale <= 0: raise ValueError('Escala inválida')
    return sum(max(1,round(width*scale)) for _,_,width in MODE_BUTTONS)+3*max(1,round(NATIVE_BUTTON_WIDTH*scale))


def fit_window(work_width, work_height, scale):
    """Physical-pixel bounds, respecting the usable monitor rather than its full screen.

    On exceptionally small/high-DPI monitors, use every available pixel. The responsive
    content remains responsible for scrolling rather than extending beneath the taskbar.
    """
    if min(work_width, work_height) <= 0 or scale <= 0:
        raise ValueError("Área útil ou escala inválida")
    minimum = tuple(min(max(1, round(v * scale)), available)
                    for v, available in zip(MIN_WINDOW, (work_width, work_height)))
    initial = tuple(min(max(lo, round(v * scale)), available)
                    for v, lo, available in zip(DEFAULT_WINDOW, minimum, (work_width, work_height)))
    return minimum, initial


def install_chrome(form, icon_path, mode_requested=None):
    # Called synchronously by pywebview before_show on the WinForms STA.
    import ctypes
    from System.Drawing import Color, Font, Icon, Point, Region, Size
    from System.Drawing.Drawing2D import GraphicsPath
    from System.Windows.Forms import (
        Button, DockStyle, FlatStyle, FlowDirection, FlowLayoutPanel,
        FormBorderStyle, FormWindowState, Label, MouseButtons, Padding, Panel,
        Screen, Cursor, FormStartPosition, Cursors,
    )
    from System.Drawing import ContentAlignment

    def scale():
        try:
            return (ctypes.windll.user32.GetDpiForWindow(form.Handle.ToInt32()) or 96) / 96
        except (AttributeError, OSError):
            return 1

    def px(n):
        return max(1, round(n * scale()))

    bg = Color.FromArgb(15, 26, 38)
    face = Color.FromArgb(23, 35, 49)
    line = Color.FromArgb(58, 78, 93)
    text = Color.FromArgb(232, 239, 244)
    accent = Color.FromArgb(42, 183, 163)
    hover = Color.FromArgb(41, 58, 72)

    form.SuspendLayout()
    form.FormBorderStyle = getattr(FormBorderStyle, 'None')
    form.BackColor = bg
    form.ShowIcon = True
    if icon_path.is_file():
        form.Icon = Icon(str(icon_path))

    def monitor_bounds():
        return Screen.FromControl(form).WorkingArea

    work = monitor_bounds()
    minimum, initial = fit_window(work.Width, work.Height, scale())
    form.MinimumSize = Size(*minimum)
    form.MaximizedBounds = work
    form.StartPosition = FormStartPosition.Manual
    form.Size = Size(*initial)
    form.Location = Point(work.X + (work.Width - initial[0]) // 2,
                          work.Y + (work.Height - initial[1]) // 2)

    bar = Panel()
    bar.Name = 'roboNativeTitle'
    bar.Dock = DockStyle.Top
    bar.Height = px(TITLE_HEIGHT)
    bar.BackColor = face
    buttons = FlowLayoutPanel()
    buttons.Name = 'roboNativeControls'
    buttons.Dock = DockStyle.Right
    buttons.Width = title_strip_width(scale())
    buttons.WrapContents = False
    buttons.FlowDirection = FlowDirection.LeftToRight
    buttons.Margin = Padding(0)
    buttons.Padding = Padding(0)
    buttons.BackColor = face

    title = Label()
    title.Name = 'roboNativeDragRegion'
    title.Dock = DockStyle.Fill
    title.Padding = Padding(px(14), 0, 0, 0)
    title.Text = 'ROBOFICINA  ·  Engenharia robótica e eletrônica'
    title.ForeColor = text
    title.Font = Font('Segoe UI', 10)
    title.TextAlign = ContentAlignment.MiddleLeft
    title.AccessibleName = 'Mover janela ROBOFICINA'

    def control(name, glyph, action, danger=False):
        b = Button()
        b.Name = 'roboNative' + name
        b.AccessibleName = name
        b.Text = glyph
        b.Font = Font('Segoe UI Symbol', 12)
        b.Width = px(NATIVE_BUTTON_WIDTH)
        b.Height = px(TITLE_HEIGHT)
        b.Margin = Padding(0)
        b.FlatStyle = FlatStyle.Flat
        b.FlatAppearance.BorderSize = 0
        b.FlatAppearance.MouseOverBackColor = Color.FromArgb(144, 40, 52) if danger else hover
        b.FlatAppearance.MouseDownBackColor = line
        b.UseVisualStyleBackColor = False
        b.ForeColor = text if danger else accent
        b.BackColor = face
        b.Click += lambda *_: action()
        buttons.Controls.Add(b)
        return b

    def toggle_max():
        form.MaximizedBounds = monitor_bounds()
        form.WindowState = (FormWindowState.Normal
                            if form.WindowState == FormWindowState.Maximized
                            else FormWindowState.Maximized)

    minimize = control('Minimizar', '—', lambda: setattr(form, 'WindowState', FormWindowState.Minimized))
    maximize = control('Maximizar', '□', toggle_max)
    close = control('Fechar', '×', form.Close, True)
    bar.Controls.Add(title)
    bar.Controls.Add(buttons)
    title.BringToFront()
    form.Controls.Add(bar)

    footer = Panel()
    footer.Name = 'roboNativeResizeBar'
    footer.Dock = DockStyle.Bottom
    footer.Height = px(9)
    footer.BackColor = face
    grip = Label()
    grip.Name = 'roboNativeResizeGrip'
    grip.AccessibleName = 'Redimensionar janela'
    grip.Text = '◢'
    grip.ForeColor = accent
    grip.Font = Font('Segoe UI Symbol', 8)
    grip.TextAlign = ContentAlignment.MiddleRight
    grip.Dock = DockStyle.Right
    grip.Width = px(22)
    grip.Cursor = Cursors.SizeNWSE
    footer.Controls.Add(grip)
    form.Controls.Add(footer)
    # WinForms docks in reverse z-order; put the web view first to fill the remainder.
    form.webview.Dock = DockStyle.Fill
    form.webview.BringToFront()

    drag_state, resize_state = {}, {}

    def begin_drag(sender, event):
        if event.Button == MouseButtons.Left and form.WindowState == FormWindowState.Normal:
            drag_state.update(start=Cursor.Position, origin=form.Location)
            sender.Capture = True

    def move_drag(sender, event):
        if drag_state and sender.Capture:
            pos, start, origin = Cursor.Position, drag_state['start'], drag_state['origin']
            form.Location = Point(origin.X + pos.X - start.X, origin.Y + pos.Y - start.Y)

    def end_drag(sender, event):
        drag_state.clear()
        sender.Capture = False

    title.MouseDown += begin_drag
    title.MouseMove += move_drag
    title.MouseUp += end_drag
    title.MouseCaptureChanged += lambda sender, _: drag_state.clear() if not sender.Capture else None
    title.MouseDoubleClick += lambda *_: toggle_max()

    def begin_resize(sender, event):
        if event.Button == MouseButtons.Left and form.WindowState == FormWindowState.Normal:
            resize_state.update(start=Cursor.Position, original=form.Size)
            sender.Capture = True

    def move_resize(sender, event):
        if resize_state and sender.Capture:
            pos, start, original = Cursor.Position, resize_state['start'], resize_state['original']
            area = monitor_bounds()
            low = form.MinimumSize
            width = max(low.Width, min(area.Width, original.Width + pos.X - start.X))
            height = max(low.Height, min(area.Height, original.Height + pos.Y - start.Y))
            form.Size = Size(width, height)

    def end_resize(sender, event):
        resize_state.clear()
        sender.Capture = False

    grip.MouseDown += begin_resize
    grip.MouseMove += move_resize
    grip.MouseUp += end_resize
    grip.MouseCaptureChanged += lambda sender, _: resize_state.clear() if not sender.Capture else None

    def apply_rounding(*_):
        old = form.Region
        if form.WindowState != FormWindowState.Normal:
            if old is not None:
                form.Region = None
                old.Dispose()
            return
        w, h = form.Width, form.Height
        if min(w, h) < 2:
            return
        d = min(px(CORNER_RADIUS * 2), w, h)
        path = GraphicsPath()
        try:
            path.AddArc(0, 0, d, d, 180, 90)
            path.AddArc(w-d, 0, d, d, 270, 90)
            path.AddLine(w, d//2, w, h)
            path.AddLine(w, h, 0, h)
            path.AddLine(0, h, 0, d//2)
            path.CloseFigure()
            form.Region = Region(path)
        finally:
            path.Dispose()
        if old is not None:
            old.Dispose()

    def on_size(*_):
        maximized = form.WindowState == FormWindowState.Maximized
        maximize.Text = '❐' if maximized else '□'
        maximize.AccessibleName = 'Restaurar' if maximized else 'Maximizar'
        grip.Visible = not maximized
        apply_rounding()

    def adjust_monitor(*_):
        area = monitor_bounds()
        minimum, _initial = fit_window(area.Width, area.Height, scale())
        form.MinimumSize = Size(*minimum)
        form.MaximizedBounds = area

    form.SizeChanged += on_size
    form.LocationChanged += adjust_monitor
    form.ResumeLayout(True)
    form.PerformLayout()
    on_size()
    return {'bar': bar, 'footer': footer, 'title': title, 'minimize': minimize,
            'maximize': maximize, 'close': close, 'toggle_max': toggle_max,
            'grip': grip, 'button_panel':buttons}

