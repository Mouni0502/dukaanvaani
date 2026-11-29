FROM nginx:alpine
COPY index.html style.css parser.js text.js app.js /usr/share/nginx/html/
