import React from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';

export function render(url: string) {
  const html = renderToString(<App />);
  return `<!DOCTYPE html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>StarGenius AI - Selfies avec Célébrités</title>
    <meta name="description" content="Générez des selfies ultra-réalistes avec vos célébrités préférées grâce à l'IA" />
  </head>
  <body>
    <div id="root">${html}</div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`;
}