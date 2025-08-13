CineMatch — MVP (v0.2)

Conteúdo deste pacote:
- index.html            → Landing page + recomendador na própria página (client-side)
- films_seed.json       → Base de filmes (gerado a partir de films_seed.csv)
- films_seed.csv        → A tua base original (não precisa para correr no browser, só referência)

Como testar localmente (sem backend):
1) Abrir um terminal nesta pasta e executar:
   python3 -m http.server 8080
2) No browser, abrir: http://localhost:8080
3) Mudar filtros e clicar em "Recomendar".

Personalização rápida:
- Abre index.html e altera:
  - O email no rodapé (procura "you@example.com").
  - As opções dos select (se quiseres).
  - O estilo (CSS no <style> do topo).

Publicar online (qualquer serviço estático):
- GitHub Pages / Netlify / Vercel: faz upload de index.html e films_seed.json.
- Garantir que ambos os ficheiros estão na mesma pasta.

Enviar por email (opcional, versão alternativa):
- No README anterior, tens instruções para Forms + Sheets + Apps Script.
- Nessa versão, as recomendações são enviadas por email; aqui são exibidas no site.

Bom filme! 🍿
