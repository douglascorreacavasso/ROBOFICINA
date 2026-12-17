import {readFileSync} from 'node:fs';
function bateria(fonte,nova){
 const m=new Function(fonte.replace(/^export /gm,'')+'\nreturn {CIRCUITOS,conferirPinos'+(nova?',auditarCircuito':'')+'};')();
 const bloco=(peca,bus,pino,sinal,end)=>({peca,bus,fios:[[pino,sinal],...(end?[['GPIO2','SCL']]:[])],...(end?{end}:{})});
 const casos=[
  ['SPI/I2C incompatíveis',[bloco('SPI','spi','GPIO1','SDA'),bloco('I2C','i2c','GPIO1','SDA','0x3c')],true],
  ['I2C duplicado',[bloco('A','i2c','GPIO1','SDA','0x3c'),bloco('B','i2c','GPIO1','SDA','0x3C')],true],
  ['I2C compartilhado correto',[bloco('A','i2c','GPIO1','SDA','0x3c'),bloco('B','i2c','GPIO1','SDA','0x40')],false],
  ['I2C SDA/SCL cruzados',[bloco('A','i2c','GPIO1','SDA'),bloco('B','i2c','GPIO1','SCL')],true],
  ['GPIO99',[bloco('A','gpio','GPIO99','out')],true],
  ['GPIO24 inexistente',[bloco('A','gpio','GPIO24','out')],true],
  ['GPIO reservado',[bloco('A','gpio','GPIO26','out')],true],
  ['SPI CS repetido',[bloco('A','spi','GPIO14','CS'),bloco('B','spi','GPIO14','CS')],true],
  ['SPI relógio compartilhado',[bloco('A','spi','GPIO21','SCL'),bloco('B','spi','GPIO21','SCK')],false],
  ['Alias XIAO',[bloco('A','gpio','D8 (GPIO7)','out'),bloco('B','gpio','GPIO7','out')],true],
 ];
 const catalogo=Object.keys(m.CIRCUITOS).map(id=>({id,erros:m.conferirPinos(id)}));
 let ok=0,fail=0,detalhes=[];
 for(const [nome,blocos,esperado] of casos){
   m.CIRCUITOS.__teste={mcu:'ESP32-S3',blocos,logica:[]};
   const erros=m.conferirPinos('__teste'),passou=(erros.length>0)===esperado;
   passou?ok++:fail++;detalhes.push({nome,passou,erros});
 }
 delete m.CIRCUITOS.__teste;
 const ausente=nova?m.auditarCircuito('inexistente').estado==='ausente':false;
 ausente?ok++:fail++;
 return {ok,fail,detalhes,catalogo};
}
const r=bateria(readFileSync(new URL('../web/circuitos.js',import.meta.url),'utf8'),true);
console.log(JSON.stringify(r,null,2));if(r.fail)process.exitCode=1;
