// ROBOFICINA — suporte lateral experimental BMO (mm, coordenadas da montagem).
// NÃO homologado para impressão/montagem: sem fixação, eixo de transmissão ou servo dimensionado.
// Pivô candidato X, Y=0, Z=16; sapata segue a superfície inferior medida com folga.
lado = "d"; // [d,e,par]
diametro_furo = 3.2; // hipótese de protótipo, não especificação do eixo
$fn = 64;
assert(lado == "d" || lado == "e" || lado == "par", "Lado inválido");
assert(diametro_furo >= 2 && diametro_furo <= 4.2, "Furo experimental de 2 a 4,2 mm");
module suporte_d(df=diametro_furo) {
    difference() {
        union() {
            // Orelha lateral: espessura 4 mm no eixo X.
            translate([54,-5,10]) cube([4,12,12]);
            // Sapata curva aproximada por segmentos; sobreposição de 1 mm com orelha.
            translate([0,0,10]) linear_extrude(height=12)
                polygon([[54,6],[62,6],[62,14.064],[60,12.526],[58,11.301],[56,10.334],[54,9.591]]);
        }
        // Alojamento transversal do eixo: cilindro atravessa toda a orelha.
        translate([53,0,16]) rotate([0,90,0]) cylinder(h=6,d=df);
    }
}
if (lado == "d" || lado == "par") suporte_d();
if (lado == "e" || lado == "par") mirror([1,0,0]) suporte_d();
