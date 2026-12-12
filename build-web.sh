#!/bin/sh
# Usage: ./build-web.sh preview  -> dist/ (sample data, view switcher)
#        ./build-web.sh live     -> ../priche-server/app.html (real server, one file)
set -e
cd "$(dirname "$0")"
rm -rf dist
if [ "$1" = live ]; then
  EXPO_PUBLIC_API_URL=https://api.priche.be EXPO_OFFLINE=1 CI=1 npx expo export --platform web >/dev/null
else
  EXPO_PUBLIC_PREVIEW=1 EXPO_OFFLINE=1 CI=1 npx expo export --platform web >/dev/null
fi
cd dist
sed -i 's#<title>[^<]*</title>#<title>Priche</title>#; s#src="/_expo#src="./static#; s#href="/favicon[^"]*"#href="./favicon.ico"#' index.html
mv _expo static
sed -i 's#"/assets/#"./assets/#g' static/static/js/web/*.js
if [ "$1" = live ]; then python3 ../inline.py ../../priche-server/app.html; fi
