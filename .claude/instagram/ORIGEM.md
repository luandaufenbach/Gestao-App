# Origem das skills `ig-*`

As treze skills `ig-*` em `.claude/skills/` vieram de um pacote de terceiro.

- **Projeto:** instagram-agent-skill
- **Autor:** Jake Schincariol
- **Repositório:** https://github.com/Jakeschincariol/instagram-agent-skill
- **Licença:** MIT (texto completo abaixo)

## O que foi alterado aqui

1. **O travessão foi preservado.** `ig-human/slop.json` perdeu a regra que
   converte `—` em vírgula, e `ig-human/detect.py` parou de pontuar o
   travessão como impressão digital de IA. Motivo no comentário do código:
   no gestaoApp o travessão é voz deliberada.
2. **O `voice.md` ficou no projeto.** `ig-plan` e `ig-reel` apontavam para
   `~/.claude/instagram/voice.md`, fora do repositório. Agora apontam para
   `.claude/instagram/voice.md`, versionado junto.

Nada mais foi tocado. Para comparar com o original, clone o repositório acima.

## Licença

```
MIT License

Copyright (c) 2026 Jake Schincariol

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
