"""Diagnóstico de dependências, sem importar ou executar o núcleo externo."""
import os
from pathlib import Path

ARQUIVOS = ('nucleo_app.py',) + tuple('web/' + p for p in (
    'aprendizado.js', 'conversa.js', 'emocao.js', 'oficina_avr.js',
    'oficina_compilador.js', 'oficina_eletrica.js', 'oficina_exemplos.js',
    'oficina_fisica.js', 'oficina_robo.js', 'pecas.js', 'rosto.js', 'voz.js',
    'vendor/three/three.module.min.js',
    'vendor/three/addons/controls/OrbitControls.js',
    'vendor/three/addons/environments/RoomEnvironment.js',
    'vendor/three/addons/exporters/STLExporter.js',
)) + tuple('motores/' + p for p in ('p_util.py', 'p_img.py', 'p_kirchhoff.py', 'kirchhoff.py', 'testpilot.py', 'scanpcb.py'))

def diagnosticar(base, ambiente=None):
    ambiente = os.environ if ambiente is None else ambiente
    base = Path(base).resolve()
    explicito = ambiente.get('ROBOFICINA_NUCLEO')
    candidatos = ([Path(explicito).expanduser()] if explicito else
                  [base / 'nucleo', base.parent.parent / '_COMUM' / '_NUCLEO_ROBOS'])
    tentativas = []
    for candidato in candidatos:
        raiz = candidato.resolve()
        faltantes = [p for p in ARQUIVOS if not (raiz / p).is_file()]
        tentativas.append({'raiz': str(raiz), 'faltantes': faltantes})
        if not faltantes:
            return {'ok': True, 'nucleo': str(raiz), 'tentativas': tentativas,
                    'escopo': 'Presença de arquivos; dependências e execução não homologadas.'}
    return {'ok': False, 'nucleo': None, 'tentativas': tentativas,
            'escopo': 'Núcleo ausente ou incompleto; informe ROBOFICINA_NUCLEO.'}
