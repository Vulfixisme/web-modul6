# Dashboard Modul 6: situs statis, semua model TensorFlow.js jalan di browser
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html gaya.css info.json /usr/share/nginx/html/
COPY js /usr/share/nginx/html/js
COPY lib /usr/share/nginx/html/lib
COPY gambar /usr/share/nginx/html/gambar
COPY models /usr/share/nginx/html/models
EXPOSE 80
