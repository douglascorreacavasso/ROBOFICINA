# -*- coding: utf-8 -*-
"""ROBOFICINA — clones 3D dos robozinhos (projeto 33). Abre como PROGRAMA do Windows (janela própria).

Escrito pelo Claude em 16/11/2026 a pedido do doug.
Uso:
  ROBOFICINA.bat                     (atalho: janela própria, sem console)
  python main.py --sem-janela        (só o servidor, para testes: http://127.0.0.1:47871/)
"""
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
NUCLEO = os.path.abspath(os.path.join(AQUI, '..', '..', '_COMUM', '_NUCLEO_ROBOS'))
sys.path.insert(0, NUCLEO)
from nucleo_app import Programa, preparar_saida_sem_console, ja_aberto, janela_edge  # noqa: E402

PORTA = int(os.environ.get('ROBOFICINA_PORTA', '47871'))

if __name__ == '__main__':
    preparar_saida_sem_console('roboficina')
    if ja_aberto(PORTA, 'roboficina') and '--sem-janela' not in sys.argv:
        janela_edge(f'http://127.0.0.1:{PORTA}/', 'roboficina')
        sys.exit(0)
    try:   # opção nova (20/11): abre o Motor 3D local (só carrega o modelo quando alguém pede uma forma)
        sys.path.insert(0, r'E:\MOTOR_3D_ABERTO\servico')
        import threading
        import cliente_motor3d
        threading.Thread(target=cliente_motor3d.garantir_aberto, daemon=True).start()
    except Exception:
        pass
    Programa('roboficina', 'ROBOFICINA — clones 3D dos robozinhos', AQUI, PORTA, versao='1.0').rodar(sem_janela='--sem-janela' in sys.argv)
