# -*- coding: utf-8 -*-
"""ROBOFICINA — clones 3D dos robozinhos (projeto 33). Abre como PROGRAMA do Windows (janela própria).

Escrito pelo Claude em 16/11/2026 a pedido do doug.
Uso:
  ROBOFICINA.bat                     (atalho: janela própria, sem console)
  python main.py --sem-janela        (só o servidor, para testes: http://127.0.0.1:47871/)
"""
import json
import os
import sys
from preflight import diagnosticar

AQUI = os.path.dirname(os.path.abspath(__file__))

def falha(msg):
    print(msg, file=sys.stderr)
    if os.name == 'nt' and '--sem-janela' not in sys.argv:
        try:
            import ctypes
            ctypes.windll.user32.MessageBoxW(None, msg, 'ROBOFICINA — diagnóstico', 0x10)
        except Exception:
            pass
    return 2

if __name__ == '__main__':
    diag = diagnosticar(AQUI)
    if '--diagnostico' in sys.argv:
        print(json.dumps(diag, ensure_ascii=False, indent=2))
        sys.exit(0 if diag['ok'] else 2)
    if not diag['ok']:
        sys.exit(falha('Núcleo incompleto. Defina ROBOFICINA_NUCLEO ou execute python main.py --diagnostico.'))
    sys.path.insert(0, diag['nucleo'])
    try:
        from nucleo_app import Programa, preparar_saida_sem_console, ja_aberto, mostrar_janela_aberta
        PORTA = int(os.environ.get('ROBOFICINA_PORTA', '47871'))
        if not 1 <= PORTA <= 65535:
            raise ValueError('Porta inválida')
    except Exception as exc:
        sys.exit(falha('Não foi possível iniciar o núcleo: ' + str(exc)))
    preparar_saida_sem_console('roboficina')
    if ja_aberto(PORTA, 'roboficina') and '--sem-janela' not in sys.argv and mostrar_janela_aberta(PORTA):
        sys.exit(0)
    try:   # opção nova (20/11): abre o Motor 3D local (só carrega o modelo quando alguém pede uma forma)
        sys.path.insert(0, os.environ.get('ROBOFICINA_MOTOR3D', r'E:\MOTOR_3D_ABERTO\servico'))
        import threading
        import cliente_motor3d
        threading.Thread(target=cliente_motor3d.garantir_aberto, daemon=True).start()
    except Exception:
        pass
    programa = Programa('roboficina', 'ROBOFICINA — Estúdio de Engenharia Robótica e Eletrônica', AQUI, PORTA, versao='0.7.0')
    try:
        from experiencia import aplicar_seed_embutido
        aplicar_seed_embutido(programa)
    except Exception as exc:
        sys.exit(falha('Não foi possível restaurar a experiência da versão: ' + str(exc)))
    programa.rodar(sem_janela='--sem-janela' in sys.argv)
