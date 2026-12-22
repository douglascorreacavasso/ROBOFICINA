import functools,http.server,sys,threading
from playwright.sync_api import sync_playwright
root,chrome,screenshot=sys.argv[1:]
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=root))
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=chrome,args=['--no-sandbox']);pg=b.new_page(viewport={'width':1410,'height':1000});errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.goto(origin+'/inspecao-v1/?id=bmo');pg.get_by_role('link',name='BOM, estado e revisões').click()
 assert pg.get_by_text('Topologia da casca',exact=False).count()==1
 assert pg.get_by_text('Lista de fabricação: não verificada.',exact=False).count()==1
 pg.get_by_role('button',name='Criar remix versionado').click()
 pg.get_by_label('Nome do remix').fill('Projeto de papel');pg.get_by_label('Notas próprias').fill('Minha anotação')
 pg.get_by_label('BOM própria:',exact=False).fill('2;Papel cartão')
 pg.get_by_role('button',name='Salvar snapshot').click()
 assert pg.get_by_role('heading',name='Revisão 2').count()==1
 assert pg.locator('pre').get_by_text('Papel cartão',exact=False).count()==1
 pg.screenshot(path=screenshot,full_page=True)
 pg.reload();assert pg.get_by_label('Nome do remix').input_value()=='Projeto de papel'
 pg.get_by_label('Comparar com revisão').select_option('1');pg.get_by_role('button',name='Restaurar como nova revisão').click()
 assert pg.get_by_role('heading',name='Revisão 3').count()==1
 assert pg.get_by_label('Nome do remix').input_value()!='Projeto de papel'
 assert pg.evaluate('Object.keys(localStorage)')==['roboficina.studio.v12.workspaces']
 pg.set_viewport_size({'width':390,'height':844});assert pg.evaluate('document.documentElement.scrollWidth===390')
 pg.goto(origin+'/estado-studio-v12/?id=bmo_brux');assert pg.get_by_text('Não há itens de origem',exact=False).count()==1
 assert not errors,errors
 print('PASS: Visão Geral, BOM parcial e ausência Brux, edição profunda, diff, recarga, rollback append-only, armazenamento isolado, 390px, sem erros JS.')
