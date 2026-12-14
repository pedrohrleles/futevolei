// Ligas e competições da Carreira
// (pasta dados/: só listas, sem lógica. Para mexer num clube, edite o arquivo da liga dele.)
//
// Para adicionar um clube: copie uma linha do arquivo da liga e troque os valores.
//   id   = nome do arquivo do escudo (assets/escudos/<id>.png); sem o arquivo, o jogo desenha um escudo genérico
//   sig  = sigla de 3 letras · nome · cam/ber = cor da camisa e da bermuda · alt = uniforme reserva [camisa, bermuda]
//   f    = força (68 a 90; decide a simulação e o salário) · par = nome do parceiro de dupla
//   art  = artigo do nome ('a' para "a Juventus", "a Roma"); sem nada, fica "o"
//   pad/cores = desenho do escudo genérico (h = listras deitadas, v = listras em pé, faixa = faixa diagonal, liso)
//
// Para adicionar uma liga: crie dados/clubes-<pais>.js, acrescente a liga em LIGAS e o arquivo no index.html.
const CLUBES=[]; // todos os clubes; os 12 do Brasil vêm primeiro (as carreiras salvas guardam esses números)
const LIGAS={
  bra:{nome:'Brasileirão',curto:'Brasileirão',pais:'Brasil',copa:'lib',estadual:true,art:'o'},
  ger:{nome:'Bundesliga',curto:'Bundesliga',pais:'Alemanha',copa:'ucl',art:'a'},
  esp:{nome:'La Liga',curto:'La Liga',pais:'Espanha',copa:'ucl',art:'a'},
  eng:{nome:'Premier League',curto:'Premier',pais:'Inglaterra',copa:'ucl',art:'a'},
  ita:{nome:'Serie A',curto:'Serie A',pais:'Itália',copa:'ucl',art:'a'},
  fra:{nome:'Ligue 1',curto:'Ligue 1',pais:'França',copa:'ucl',art:'a'},
};
// ligas em que dá para jogar (os clubes da Libertadores, liga 'sul', só disputam a copa)
const LIGAS_JOGAVEIS=['bra','ger','esp','eng','ita','fra'];
// copas continentais: quem entra
//   Libertadores: o G4 do último Brasileirão + os clubes de dados/clubes-libertadores.js (16 no total)
//   Champions League: os 3 primeiros de cada liga europeia + o melhor 4º colocado (16 no total)
const COPAS={
  lib:{nome:'Libertadores',art:'a',g4:4},
  ucl:{nome:'Champions League',art:'a',porLiga:3},
};
const ESTADUAL={rj:'Carioca',sp:'Paulista',mg:'Mineiro',rs:'Gaúcho'};
// atalho usado nos arquivos de clubes
function clube(liga,id,sig,nome,cam,ber,alt,f,par,extra){CLUBES.push({liga,id,sig,nome,cam,ber,alt,f,par,pad:'liso',cores:[cam,ber],...(extra||{})})}
