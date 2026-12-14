// ROBOFICINA - estudo geométrico de retenção axial, mm. NÃO homologado.
// Anel aberto apenas conceitual: montagem elástica, material e cargas não validados.
use <bmo_quadril_compacto.scad>
parte="conjunto"; // [suporte,bucha,eixo,anel,conjunto]
lado="d"; // [d,e]
folga_externa=0.2;
folga_interna=0.2;
$fn=64;
de=4.2-folga_externa;
di=2.5;
eixo_diam=di-folga_interna;
assert(lado=="d" || lado=="e", "Lado inválido");
assert(parte=="suporte" || parte=="bucha" || parte=="eixo" || parte=="anel" || parte=="conjunto", "Parte inválida");
assert(folga_externa>=0.1 && folga_externa<=0.4 && folga_interna>=0.1 && folga_interna<=0.4, "Folga diametral fora de faixa");
module cilx(x,h,d) { translate([x,0,16]) rotate([0,90,0]) cylinder(h=h,d=d); }
module bucha(de,di) {
    difference() {
        union() { cilx(54,4.08,de); cilx(58.04,.8,6.2); }
        cilx(53.9,5.1,di);
    }
}
module eixo(d) {
    union() {
        cilx(52,1.7,3.6); // cabeça interna; termina em X=53,7
        cilx(53.6,5.4,d); // corpo até o início do canal, X=59
        cilx(58.95,1.1,1.6); // fundo de canal; sobreposição nas duas extremidades
        cilx(60,1.5,d); // ponta externa
    }
}
module anel() {
    difference() {
        cilx(59.2,.6,3.8);
        cilx(59.1,.8,1.8);
        translate([59.1,-.4,16]) cube([.8,.8,2.1]); // abertura radial
    }
}
module conjunto() {
    if(parte=="suporte" || parte=="conjunto") color("#2fb09b") suporte_d(4.2);
    if(parte=="bucha" || parte=="conjunto") color("#e3ae53") bucha(de,di);
    if(parte=="eixo" || parte=="conjunto") color("#adb5bd") eixo(eixo_diam);
    if(parte=="anel" || parte=="conjunto") color("#e06c75") anel();
}
if(lado=="d") conjunto(); else mirror([1,0,0]) conjunto();
