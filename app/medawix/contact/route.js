import { textPage } from '../../../lib/medawix/html.mjs';
export const dynamic = 'force-static';
export const GET = () => textPage({ path: '/contact', title: 'تواصل مع Medawix ميداويكس', h1: 'تواصل معانا', lead: 'سعر غلط، أو صنف ناقص، أو اقتراح؟ ابعتلنا.',
  description: 'ابعت تصحيح سعر أو معلومة، أو صنف ناقص فى دليل Medawix.', html: `
<p>اكتب اسم الصنف وتركيزه والسعر اللي على العلبة. الصيدلي بيراجع أي تصحيح قبل ما يظهر على الموقع.</p>
<div id="mwcontact"><noscript><p>الفورم محتاج JavaScript شغال فى المتصفح.</p></noscript></div>
<h2>حالة طارئة؟</h2>
<p>الموقع مش للطوارئ. كلم الإسعاف على <a href="tel:123">123</a>.</p>` });
