// Filtros de la vitrina de tango. Una casa se ve si alguna de sus opciones cumple todo lo marcado a la vez. Sin JavaScript se ven todas.
(function(){var b=document.querySelector("[data-vitrine]");if(!b)return;
var cards=[].slice.call(document.querySelectorAll("[data-v]")),bt=[].slice.call(b.querySelectorAll("[data-f]")),n=b.querySelector("[data-n]"),max=+n.dataset.max,on={};
// Los eventos de fecha única (Réveillon) van aparte: los filtros no los tocan.
cards=cards.filter(function(c){return !c.closest("#reveillon")});
function run(){var c=0,any=bt.some(function(x){return on[x.dataset.f]});
cards.forEach(function(e){var ok=JSON.parse(e.dataset.v).some(function(v){return(!on.only||!v[1])&&(!on.dinner||v[1])&&(!on.transfer||v[2])&&(!on.cheap||(v[0]>0&&v[0]<=max))});e.hidden=!ok;if(ok)c++});
bt.forEach(function(x){x.setAttribute("aria-pressed",on[x.dataset.f]?"true":"false")});
n.textContent=!any?"":c===0?n.dataset.none:c===1?n.dataset.one:n.dataset.many.replace("{n}",c)}
bt.forEach(function(x){x.addEventListener("click",function(){var k=x.dataset.f;on[k]=!on[k];if(on[k]&&k==="only"){on.dinner=on.transfer=false}if(on[k]&&(k==="dinner"||k==="transfer"))on.only=false;run()})});
b.hidden=false;run()})();
