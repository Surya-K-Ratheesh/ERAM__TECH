const fs = require('node:fs');
const pages = {
  "/aluminum-company-dammam/": ["Aluminum Fabrication in Dammam","تصنيع الألمنيوم في الدمام","Explore Eram Tech’s aluminum doors, windows and glass railings in Dammam, Saudi Arabia. Find the workshop and prepare measurements for a quote.","تعرّف على أبواب ونوافذ الألمنيوم والدرابزين الزجاجي من إرم التقنية بالدمام، واعرف موقع الورشة والقياسات المطلوبة لطلب عرض سعر."],
  '/': ['Aluminum, Glass & Stainless Steel Fabrication in Saudi Arabia','تصنيع الألمنيوم والزجاج والستانلس ستيل في السعودية','Explore Eram Tech’s aluminum doors, windows, skylights and glass railings, fabricated and installed in Saudi Arabia.','اكتشف أبواب ونوافذ الألمنيوم والمناور والدرابزين الزجاجي التي تصنعها إرم التقنية وتركبها في السعودية.'],
  '/about/': ['Our Aluminum Workshop in Dammam, Saudi Arabia','ورشتنا لتصنيع الألمنيوم في الدمام، السعودية','See the Eram Tech workshop and meet the team behind our architectural aluminum, glass and stainless steel installations.','تعرّف على ورشة إرم التقنية وفريق تصنيع وتركيب الألمنيوم والزجاج والستانلس ستيل.'],
  '/contact/': ['Contact Our Fabrication Team in Saudi Arabia','تواصل مع فريقنا في السعودية','Find our Dammam workshop on the map or send project details and photos to Eram Tech for an aluminum, glass or stainless steel enquiry.','اعثر على ورشتنا في الدمام على الخريطة أو أرسل تفاصيل مشروعك وصوره للاستفسار عن أعمال الألمنيوم والزجاج والستانلس ستيل.'],
  '/projects/': ['Aluminum and Glass Projects in Saudi Arabia','مشاريع الألمنيوم والزجاج في السعودية','See photos and videos of Eram Tech installations including entrance doors, skylights and glass balustrades.','شاهد صور وفيديوهات لأعمال إرم التقنية من أبواب المداخل والمناور والدرابزين الزجاجي.'],
  '/products/': ['Architectural Aluminum and Glass Products','منتجات الألمنيوم والزجاج المعمارية','Browse our windows, doors, cladding, handrails, skylights, garage doors and rolling shutters for projects in Saudi Arabia.','تصفح النوافذ والأبواب والكسوات والدرابزين والمناور وأبواب الكراج والشتر لمشاريعك في السعودية.'],
  '/products/doors/': ['Aluminum Pivot and Hinged Doors','أبواب ألمنيوم محورية ومفصلية','Compare pivot and hinged entrance doors in 3D. Try glass and metal finishes and view photos of installed doors in Saudi Arabia.','قارن الأبواب المحورية والمفصلية بنماذج ثلاثية الأبعاد وجرّب أنواع الزجاج والتشطيبات وشاهد صور التركيبات.'],
  '/products/windows/': ['Aluminum Windows in Saudi Arabia','نوافذ ألمنيوم في السعودية','Explore aluminum window frames and glazing options and discuss your window openings with Eram Tech in Saudi Arabia.','استكشف خيارات إطارات الألمنيوم والزجاج للنوافذ وناقش مقاسات مشروعك مع إرم التقنية في السعودية.'],
  '/products/hand-rails/': ['Glass and Stainless Steel Handrails','درابزين زجاج وستانلس ستيل','Explore stair and balcony railings in 3D, compare glass and metal finishes and see photos of Eram Tech installations.','استكشف درابزين السلالم والشرفات بنماذج ثلاثية الأبعاد وقارن تشطيبات الزجاج والمعادن وشاهد صور أعمالنا.'],
  '/products/sky-light/': ['Glass Skylights in Saudi Arabia','مناور زجاجية في السعودية','Compare glass skylight designs in 3D and see how overhead glazing brings daylight into homes in Saudi Arabia.','قارن تصاميم المناور الزجاجية ثلاثية الأبعاد وشاهد كيف تدخل الإضاءة الطبيعية إلى المنازل في السعودية.'],
  '/products/cladding/': ['Architectural Facade Cladding','تكسية واجهات المباني','Explore exterior cladding for building facades and discuss finishes and project requirements with Eram Tech in Saudi Arabia.','تعرّف على خيارات تكسية واجهات المباني وناقش التشطيبات ومتطلبات مشروعك مع إرم التقنية في السعودية.'],
  '/products/garage-doors/': ['Garage Doors in Saudi Arabia','أبواب كراج في السعودية','Explore garage door solutions and share your opening dimensions and access requirements with Eram Tech.','استكشف حلول أبواب الكراج وأرسل أبعاد الفتحة ومتطلبات الدخول إلى فريق إرم التقنية.'],
  '/products/rollup-shutters/': ['Roll-Up Shutters in Saudi Arabia','أبواب شتر في السعودية','Explore rolling shutters for shops, storage areas and service entrances. Contact Eram Tech to discuss your opening.','استكشف أبواب الشتر للمحلات والمستودعات ومداخل الخدمات وتواصل مع إرم التقنية لمناقشة المقاسات.']
};
function sitemap(origin) {
  const urls = Object.keys(pages).flatMap(path => [path,path+'?lang=ar']);
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(path=>'  <url><loc>'+origin+path+'</loc></url>').join('\n')+'\n</urlset>\n';
}
module.exports = {sitemap};
if (require.main === module) {
  const url = new URL(process.argv[2] || 'https://www.eramtechksa.com');
  if (url && (url.protocol !== 'https:' || url.href !== url.origin+'/')) throw Error('Supply the HTTPS site origin only');
  const origin = url?.origin || '';
  const products = Object.keys(pages).filter(p=>p.startsWith('/products/') && p!='/products/');
  const business = {
    '@type':'LocalBusiness','@id':origin+'/#business',name:'Eram Tech',alternateName:['Eram Tech Aluminum Solutions','إرم التقنية'],
    url:origin+'/',logo:origin+'/assets/eram-logo.svg',image:origin+'/assets/workshop-forecourt.jpg',
    telephone:'+966542318339',email:'info@eramtechksa.com',areaServed:'Saudi Arabia',
    address:{'@type':'PostalAddress',addressLocality:'Dammam',addressRegion:'Eastern Province',addressCountry:'SA'},
    geo:{'@type':'GeoCoordinates',latitude:26.448895,longitude:50.039623},
    hasMap:'https://maps.google.com/?q=26.448895,50.039623',
    sameAs:['https://www.instagram.com/eramtech_ksa/'],
    knowsAbout:products.map(p=>pages[p][0].replace(' in Saudi Arabia',''))
  };
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;');
  const images = {
    '/products/doors/':'wood-entrance.jpg','/products/hand-rails/':'rails/smoked-1.jpg',
    '/products/sky-light/':'grid-entrance.jpg','/products/windows/':'windows/terrace-1.jpg',
    '/products/garage-doors/':'previews/garage.jpg','/products/rollup-shutters/':'previews/shutter.jpg',
    '/products/cladding/':'aluminum-detail.jpg','/projects/':'stair-window.jpg','/about/':'workshop/overview.jpg'
  };
  for(const [path,[en,ar,desc,descAr]] of Object.entries(pages)){
    const file='.'+path+'index.html';
    const page={'@type':({'/contact/':'ContactPage','/about/':'AboutPage','/products/':'CollectionPage','/projects/':'CollectionPage'})[path]||'WebPage',
      name:en,alternateName:ar,description:desc,inLanguage:'en',url:origin+path,publisher:{'@id':business['@id']}};
    if(products.includes(path)) page.mainEntity={'@type':'Service',name:en,alternateName:ar,url:origin+path,serviceType:en,provider:page.publisher,areaServed:'Saudi Arabia'};
    const graph=[page];
    graph.push(business);
    if(path==='/') graph.push({'@type':'WebSite',name:'Eram Tech',url:origin+'/',inLanguage:['en','ar'],publisher:page.publisher});
    const head=[
      '<title data-ar="'+ar+' | إرم التقنية">'+escape(en)+' | Eram Tech</title>',
      '<meta name="description" content="'+escape(desc)+'" data-ar="'+descAr+'">',
      '<meta name="robots" content="index,follow,max-image-preview:large">',
      '<meta property="og:type" content="website">',
      '<meta property="og:site_name" content="Eram Tech">',
      '<meta property="og:title" content="'+escape(en)+' | Eram Tech">',
      '<meta property="og:description" content="'+escape(desc)+'">',
      '<meta property="og:image" content="'+origin+'/assets/'+(images[path]||'workshop-forecourt.jpg')+'">',
      '<meta property="og:url" content="'+origin+path+'">',
      '<meta name="twitter:card" content="summary_large_image">',
      '<link rel="canonical" href="'+origin+path+'">',
      ...(origin?['<link rel="alternate" hreflang="en" href="'+origin+path+'">','<link rel="alternate" hreflang="ar" href="'+origin+path+'?lang=ar">']:[]),
      '<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph})+'</script>'
    ].join('\n');
    const html=fs.readFileSync(file,'utf8');
    const next=html.replace(/<title[^>]*>.*?<\/title>\s*<meta name="description"[^>]*>(?:\s*<meta name="robots"[\s\S]*?<\/script>)?/,()=>head);
    if(!next.includes(head))throw Error(file);
    fs.writeFileSync(file,next);
  }
  fs.writeFileSync('robots.txt','User-agent: *\nAllow: /\nDisallow: /tests/\n'+(origin?'\nSitemap: '+origin+'/sitemap.xml\n':''));
  if(origin)fs.writeFileSync('sitemap.xml',sitemap(origin));
}
