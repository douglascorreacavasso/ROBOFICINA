import {DEFAULT,centerline} from './softlab-core.mjs';
const rows=[];for(let segments of [3,5,8,12,24])for(let angle of [-100,-45,0,45,100]){let p={...DEFAULT,segments,angle,azimuth:0},samples=segments*8,r=centerline(p,'servo',samples);rows.push({segments,angle,lengthMm:p.length,firstTwo:[r[8].c,r[16].c]});}console.log(JSON.stringify(rows));
