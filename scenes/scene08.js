/* المشهد 8 — بيت إدريس (عصر) */
SCENES.scene08 = {
  id:'scene08',
  title:'المشهد 8 — بيت إدريس',
  bg:'idris_house',
  music:'moral_theme',
  ambient:'wind_far',
  tension:0.75,
  next:'scene09',
  script:[
    {t:'fx', name:'fade-in'},
    {t:'narr', text:'بيت نظيف أكثر من بيوت القرية كلها. على الأرض سجادة لا يعرف أهل القرية ثمنها. وعلى الطاولة كوبان، أحدهما لم يُشرب.'},
    {t:'show', who:'idris', pose:'stand', at:'center', size:3, expr:'angry'},
    {t:'say', who:'idris', pose:'stand', expr:'angry', at:'center', text:'أخذوا أرضي، وأخذوا أخي. الملك وجنوده، ولا أحد سمع صوتنا! لا قاضٍ، ولا جار.'},
    {t:'show', who:'malik', pose:'stand', at:'left', size:3, expr:'neutral'},
    {t:'say', who:'malik', pose:'stand', expr:'neutral', at:'left', text:'فألقيتَ ظلم الملك على رؤوس القرية.'},
    {t:'say', who:'idris', pose:'think', expr:'sad', at:'center', text:'الوحوش وحدها تستطيع الوصول إليه. هكذا فهمت.'},
    {t:'fx', name:'shake'},
    {t:'say', who:'idris', pose:'roar', expr:'angry', at:'center', text:'ماذا تريد مني يا تاجر الرخيص؟ أن يسمع الجميع ما لا يُسمع؟'},
    {t:'say', who:'malik', pose:'think', expr:'neutral', at:'left', text:'أريد الحجر الذي خلف دفترك. أنت كتبتَ ما جعل الوحوش تصل إلى هنا.'},
    {t:'say', who:'idris', pose:'stand', expr:'sad', at:'center', text:'لو كنت مكانك لشكرتني. الملك سيُصلح كل شيء بعد أن ينتهي غضبه.'},
    {t:'say', who:'malik', pose:'stand', expr:'angry', at:'left', text:'الملك لا يصلح. هو يعدّ القتلى، وأنت تعدّ ما أخذته منهم.'},
    {t:'sfx', name:'horn'},
    {t:'fx', name:'shake'},
    {t:'narr', text:'وصل الملك وحرسه ليمحو الأدلة قبل أن تنتشر. أبواق تملأ الشارع، والأبواب تُغلق واحدًا بعد الآخر. وإدريس يقف خلف الباب، يمسح يديه في ثوبه.'},
    {t:'say', who:'idris', pose:'stand', expr:'surprised', at:'center', text:'جاء مبكرًا… كان يجب أن يأتي بعد الغروب.'},
    {t:'say', who:'malik', pose:'stand', expr:'neutral', at:'left', text:'هذا خطأك أنت. من يستأجر وحشًا لا يحدد له الموعد.'},
    {t:'fx', name:'vignette'},
    {t:'wait', ms:800}
  ]
};
