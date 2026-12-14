// ROBOFICINA — conjunto de bancada, em mm. NÃO é transmissão funcional.
// Reutiliza o suporte original; não altera carcaça ou pernas. Eixo de teste não chega à perna.
use <bmo_quadril_compacto.scad>
parte = "conjunto"; // [suporte,bucha,eixo,conjunto]
lado = "d"; // [d,e]
folga_externa = 0.20; // diametral, entre suporte e bucha
folga_interna = 0.20; // diametral, entre bucha e eixo
$fn = 64;
diametro_furo = 4.2;
diametro_interno = 2.5;
diametro_externo = diametro_furo-folga_externa;
diametro_eixo = diametro_interno-folga_interna;
assert(parte=="suporte"||parte=="bucha"||parte=="eixo"||parte=="conjunto", "Parte inválida");
assert(lado=="d"||lado=="e", "Lado inválido");
assert(folga_externa>=0.10 && folga_externa<=0.40, "Folga externa de 0,10 a 0,40 mm");
assert(folga_interna>=0.10 && folga_interna<=0.40, "Folga interna de 0,10 a 0,40 mm");
assert((diametro_externo-diametro_interno)/2>=0.65, "Parede radial inferior a 0,65 mm");
module cilindro_x(x,h,d) {
    translate([x,0,16]) rotate([0,90,0]) cylinder(h=h,d=d);
}
module bucha_d() {
    difference() {
        union() {
            cilindro_x(54,4.08,diametro_externo);
            cilindro_x(58.04,0.8,6.2);
        }
        cilindro_x(53.9,5.1,diametro_interno);
    }
}
module eixo_d() {
    // Calibrador coaxial; sem ligação à perna, motor ou retenção axial.
    cilindro_x(52,8,diametro_eixo);
}
module conjunto_d() {
    if(parte=="suporte"||parte=="conjunto") color("#2fb09b") suporte_d(diametro_furo);
    if(parte=="bucha"||parte=="conjunto") color("#e3ae53") bucha_d();
    if(parte=="eixo"||parte=="conjunto") color("#adb5bd") eixo_d();
}
if(lado=="d") conjunto_d(); else mirror([1,0,0]) conjunto_d();
