// ROBOFICINA - placa de bancada com gabarito de motor hipotético, mm.
// NÃO representa um servo comercial, nem uma transmissão ou montagem homologada.
use <bmo_quadril_compacto.scad>
use <bmo_quadril_retencao.scad>
lado="d"; // [d,e]
parte="conjunto"; // [placa,gabarito,conjunto]
folga=0.2;
passo_furos=10;
$fn=64;
assert(lado=="d" || lado=="e", "Lado inválido");
assert(parte=="placa" || parte=="gabarito" || parte=="conjunto", "Parte inválida");
assert(folga>=0.1 && folga<=0.4, "Folga fora da faixa");
assert(passo_furos>=8 && passo_furos<=10, "Passo fora da faixa");
module placa_d() {
    difference() {
        union() {
            suporte_d(4.2);
            translate([61.5,6,10]) cube([1.5,1,12]);
            translate([62.5,-10.5,8]) cube([2,17,16]);
        }
        // Furo central de passagem, não é mancal nem acoplamento.
        translate([62.4,0,16]) rotate([0,90,0]) cylinder(h=2.2,d=5);
        for (y=[-passo_furos/2,passo_furos/2],z=[16-passo_furos/2,16+passo_furos/2])
            translate([62.4,y,z]) rotate([0,90,0]) cylinder(h=2.2,d=2.2);
    }
}
module gabarito_d() {
    // Volume reservado 10 x 14 x 14; folga axial de 0,2 mm da placa.
    translate([64.7,-9,9]) cube([10,14,14]);
}
module estudo_d() {
    if(parte=="placa" || parte=="conjunto") color("#2fb09b") placa_d();
    if(parte=="gabarito" || parte=="conjunto") color("#777777",0.5) gabarito_d();
    if(parte=="conjunto") {
        color("#e3ae53") bucha(4.2-folga,2.5);
        color("#adb5bd") eixo(2.5-folga);
        color("#e06c75") anel();
    }
}
if(lado=="d") estudo_d(); else mirror([1,0,0]) estudo_d();
