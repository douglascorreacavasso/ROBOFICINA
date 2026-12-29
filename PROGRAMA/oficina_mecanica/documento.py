"""DOCUMENTO: monta o Word do robô (fotos, camadas, circuitos, GIF, peças e programa) sem precisar do Word nem de biblioteca de fora.
Entrada: {titulo, sub, blocos:[{t:'h1'|'h2'|'p'|'nota'|'item'|'img'|'tabela'|'codigo'|'pagina', ...}]}. Imagem: v = data:image/...;base64 ou bytes."""
import base64, io, re, time, zipfile
from xml.sax.saxutils import escape
W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"'
CAB = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'; LARG = 9638   # área útil do A4 com 2 cm de margem, em vigésimos de ponto
limpo = lambda s: escape(re.sub(r'[^\t\n\r\x20-\ud7ff\ue000-\ufffd\U00010000-\U0010ffff]', '', str(s)), {'"': '&quot;'})
def corre(s, extra=''): return f'<w:r>{"<w:rPr>" + extra + "</w:rPr>" if extra else ""}<w:t xml:space="preserve">{limpo(s)}</w:t></w:r>'
def par(s, estilo=None, extra='', ppr=''): e = f'<w:pStyle w:val="{estilo}"/>' if estilo else ''; return f'<w:p>{"<w:pPr>" + e + ppr + "</w:pPr>" if e or ppr else ""}{corre(s, extra)}</w:p>'
def bytes_de(v):
    if isinstance(v, bytes): return v
    m = re.match(r'data:image/(?:png|jpeg|gif|webp);base64,(.+)$', str(v), re.S)
    if not m: raise ValueError('imagem em formato desconhecido')
    return base64.b64decode(m.group(1), validate=True)
def prepara(b):
    """GIF vai inteiro (o Word novo toca); o resto vira JPEG para o arquivo não pesar"""
    from PIL import Image
    im = Image.open(io.BytesIO(b)); w, h = im.size
    if im.format == 'GIF': return b, 'gif', w, h
    if im.mode in ('RGBA', 'LA', 'P'): f = Image.new('RGB', im.size, '#ffffff'); im = im.convert('RGBA'); f.paste(im, mask=im.split()[3]); im = f
    im = im.convert('RGB'); im.thumbnail((1800, 1800)); s = io.BytesIO(); im.save(s, 'JPEG', quality=86, optimize=True); return s.getvalue(), 'jpeg', *im.size
def tabela(linhas, larg=None):
    n = max(len(l) for l in linhas); larg = (larg or [1] * n)[:n]; t = sum(larg); ls = [int(LARG * x / t) for x in larg]; o = ['<w:tbl><w:tblPr><w:tblW w:w="%d" w:type="dxa"/><w:tblBorders>%s</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="90" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>%s</w:tblGrid>' % (sum(ls), ''.join(f'<w:{k} w:val="single" w:sz="4" w:space="0" w:color="C9D3DA"/>' for k in ('top', 'bottom', 'insideH')), ''.join(f'<w:gridCol w:w="{x}"/>' for x in ls))]
    for i, l in enumerate(linhas):
        o.append('<w:tr><w:trPr><w:cantSplit/>%s</w:trPr>' % ('<w:tblHeader/>' if not i else ''))
        for k in range(n): o.append(f'<w:tc><w:tcPr><w:tcW w:w="{ls[k]}" w:type="dxa"/>{"" if i else chr(60) + "w:shd w:val=" + chr(34) + "clear" + chr(34) + " w:color=" + chr(34) + "auto" + chr(34) + " w:fill=" + chr(34) + "E6EEF1" + chr(34) + "/>"}</w:tcPr>{par(l[k] if k < len(l) else "", "Tabela", "" if i else "<w:b/>")}</w:tc>')
        o.append('</w:tr>')
    return ''.join(o) + '</w:tbl>' + par('', 'Tabela')
ESTILOS = CAB + f'''<w:styles {W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Segoe UI" w:hAnsi="Segoe UI" w:cs="Segoe UI" w:eastAsia="Segoe UI"/><w:sz w:val="21"/><w:color w:val="17222B"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="0" w:after="60" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:b/><w:sz w:val="52"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Subtitle"><w:name w:val="Subtitle"/><w:basedOn w:val="Normal"/><w:rPr><w:color w:val="566572"/><w:sz w:val="22"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="100"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:color w:val="0F6B5C"/><w:sz w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="220" w:after="80"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="25"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Caption"><w:name w:val="caption"/><w:basedOn w:val="Normal"/><w:rPr><w:color w:val="566572"/><w:sz w:val="18"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Tabela"><w:name w:val="Tabela"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:before="30" w:after="30" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:sz w:val="18"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Codigo"><w:name w:val="Codigo"/><w:basedOn w:val="Normal"/><w:pPr><w:shd w:val="clear" w:color="auto" w:fill="F1F4F6"/><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/></w:pPr><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="16"/></w:rPr></w:style></w:styles>'''
def montar(d):
    corpo, midia = [par(d['titulo'], 'Title'), par(d.get('sub', ''), 'Subtitle')], []
    for b in d.get('blocos') or []:
        t, v = b.get('t'), b.get('v', '')
        if t in ('h1', 'h2'): corpo.append(par(v, 'Heading' + t[1]))
        elif t == 'p': corpo.append(par(v))
        elif t == 'nota': corpo.append(par(v, 'Caption'))
        elif t == 'item': corpo.append(f'<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr><w:spacing w:after="50"/></w:pPr>{corre(v)}</w:p>')
        elif t == 'codigo': corpo += [par(l, 'Codigo') for l in str(v).split('\n')] + [par('')]
        elif t == 'tabela' and v: corpo.append(tabela(v, b.get('larg')))
        elif t == 'pagina': corpo.append('<w:p><w:r><w:br w:type="page"/></w:r></w:p>')
        elif t == 'img':
            x, ext, w, h = prepara(bytes_de(v)); n = len(midia) + 1; midia.append((f'imagem{n}.{ext}', x)); mx = min(float(b.get('cm', 17)), 17.); al = float(b.get('alto', 21)); k = min(mx / w, al / h); cx, cy = int(w * k * 360000), int(h * k * 360000); nome = limpo(b.get('alt', f'Imagem {n}'))
            corpo.append(f'<w:p><w:pPr>{"<w:keepNext/>" if b.get("leg") else ""}<w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="{cx}" cy="{cy}"/><wp:docPr id="{n}" name="Imagem {n}" descr="{nome}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="{n}" name="imagem{n}.{ext}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img{n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>')
            if b.get('leg'): corpo.append(par(b['leg'], 'Caption', ppr='<w:jc w:val="center"/>'))
    R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'; rel = [('est', 'styles', 'styles.xml'), ('num', 'numbering', 'numbering.xml'), ('rod', 'footer', 'footer1.xml')] + [(f'img{i + 1}', 'image', 'media/' + n) for i, (n, _) in enumerate(midia)]
    doc = CAB + f'<w:document {W}><w:body>{"".join(corpo)}<w:sectPr><w:footerReference w:type="default" r:id="rod"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>'
    rod = CAB + f'<w:ftr {W}><w:p><w:pPr><w:pStyle w:val="Caption"/><w:tabs><w:tab w:val="right" w:pos="{LARG}"/></w:tabs></w:pPr>{corre(d["titulo"] + " · ROBOFICINA")}<w:r><w:tab/></w:r><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>'
    num = CAB + f'<w:numbering {W}><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="454" w:hanging="284"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>'
    P = 'application/vnd.openxmlformats-officedocument.wordprocessingml.'; tipos = CAB + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/>' + ''.join(f'<Override PartName="/{p}" ContentType="{c}"/>' for p, c in (('word/document.xml', P + 'document.main+xml'), ('word/styles.xml', P + 'styles+xml'), ('word/numbering.xml', P + 'numbering+xml'), ('word/footer1.xml', P + 'footer+xml'), ('docProps/core.xml', 'application/vnd.openxmlformats-package.core-properties+xml'))) + '</Types>'
    q = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()); core = CAB + f'<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>{limpo(d["titulo"])}</dc:title><dc:creator>ROBOFICINA</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">{q}</dcterms:created></cp:coreProperties>'
    N = 'xmlns="http://schemas.openxmlformats.org/package/2006/relationships"'; s = io.BytesIO()
    with zipfile.ZipFile(s, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml', tipos); z.writestr('_rels/.rels', CAB + f'<Relationships {N}><Relationship Id="d" Type="{R}/officeDocument" Target="word/document.xml"/><Relationship Id="c" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>')
        z.writestr('word/document.xml', doc); z.writestr('word/styles.xml', ESTILOS); z.writestr('word/numbering.xml', num); z.writestr('word/footer1.xml', rod); z.writestr('docProps/core.xml', core)
        z.writestr('word/_rels/document.xml.rels', CAB + f'<Relationships {N}>' + ''.join(f'<Relationship Id="{i}" Type="{R}/{t}" Target="{a}"/>' for i, t, a in rel) + '</Relationships>')
        for n, x in midia: z.writestr('word/media/' + n, x, zipfile.ZIP_STORED)
    return s.getvalue()
