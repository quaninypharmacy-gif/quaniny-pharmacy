export const dynamic='force-static';
export const GET=()=>Response.json({name:'Medawix | ميداويكس',short_name:'Medawix',id:'/',scope:'/',start_url:'/favorites',
  display:'standalone',dir:'rtl',lang:'ar',background_color:'#ffffff',theme_color:'#43205e',
  icons:[{src:'/assets/medawix/apple-touch-180.png',sizes:'180x180',type:'image/png'}]},
  {headers:{'content-type':'application/manifest+json'}});
