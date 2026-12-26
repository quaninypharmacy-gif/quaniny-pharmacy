export const dynamic='force-static';
export const GET=()=>Response.json({name:'Medawix | ميداويكس',short_name:'Medawix',id:'/',scope:'/',start_url:'/',
  display:'standalone',dir:'rtl',lang:'ar',background_color:'#ffffff',theme_color:'#43205e',
  icons:[192,512].flatMap(size=>['any','maskable'].map(purpose=>({src:`/assets/medawix/app-${size}-${purpose}.png`,sizes:`${size}x${size}`,purpose,type:'image/png'})))},
  {headers:{'content-type':'application/manifest+json'}});
