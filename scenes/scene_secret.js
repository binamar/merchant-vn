/* المشهد السري — يُفتح باكتشاف سرّ الشعار (10 ضغطات) */
SCENES.scene_secret = {
  id:'scene_secret',
  title:'سرّ — بعد العشرة',
  bg:'forest_edge',
  filter:'night',
  music:'moral_theme',
  ambient:'birds_dawn',
  tension:0.2,
  next:null,
  script:[
    {t:'fx', name:'fade-in'},
    {t:'narr', text:'لم يكن في القرية باب يفتح بعشر ضغطات. لكن مالك كان يعرف بابًا واحدًا لا يُغلق أبدًا. بابٌ اسمه الورق.'},
    {t:'show', who:'malik', pose:'think', at:'center', size:3, expr:'sad'},
    {t:'say', who:'malik', pose:'think', expr:'sad', at:'center', text:'لكل رجلٍ سجلٌّ لا يُحرق. كتبته حين ظننت أن القتال انتهى.'},
    {t:'narr', text:'«إن قرأت هذا، فقد طرقتَ الشعار عشر مرات. لا يشبع إلا جائعٌ من عشر ضغطات. فلا تفتح بابًا لا تعرف ثمنه.»'},
    {t:'say', who:'malik', pose:'stand', expr:'neutral', at:'center', text:'خمسة أدلة لا تُباع. لكنها تفتح بابًا لا يُفتح إلا لمن جمعها كلها. وأنت جمعتها.'},
    {t:'narr', text:'— مالك: تاجرٌ كان مقاتلاً، ومقاتلٌ صار تاجرًا، ورجلٌ لا يزال يقرأ الإعدادات.'},
    {t:'wait', ms:1200},
    {t:'fx', name:'vignette'},
    {t:'narr', text:'(مشهد سرّي. عد إلى المعرض لترى ما فتحت.)'}
  ]
};
