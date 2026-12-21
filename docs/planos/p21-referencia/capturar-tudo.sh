#!/bin/sh
# As 14 capturas em 4 navegadores ao mesmo tempo (uns 12 s com GPU=1). Uso: GPU=1 sh capturar-tudo.sh http://localhost:5173
cd "$(dirname "$0")" || exit 1
B=${1:-http://localhost:5173}
rm -f capturas/medidas-*.json
for g in dinos,jogo,rugido,tela-pausa filhotes,ovos,lago costas,ajuda,ossos,pedras vale,voo,escolha; do node capturar.mjs "$B" "$g" & P="$P $!"; done
R=0; for p in $P; do wait "$p" || R=1; done
node -e 'const f=require("fs");const d="capturas/";const j={};for(const a of f.readdirSync(d).filter(a=>/^medidas-.*json$/.test(a))){Object.assign(j,JSON.parse(f.readFileSync(d+a)));f.unlinkSync(d+a)}f.writeFileSync(d+"medidas.json",JSON.stringify(j,null,2)+"\n")'
exit $R
