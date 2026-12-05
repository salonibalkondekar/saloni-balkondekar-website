FROM nginx:stable-alpine

COPY index.html view.js favicon.svg favicon.png apple-touch-icon.png og.png /usr/share/nginx/html/
COPY src/ /usr/share/nginx/html/src/
COPY classic/ /usr/share/nginx/html/classic/

EXPOSE 80
