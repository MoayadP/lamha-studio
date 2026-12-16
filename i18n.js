'use strict';

const LamhaLocale = (() => {
 const en = {
  'لمحة | استوديو للتجارب التفاعلية':'Lamha | Interactive experience studio',
  'لمحة استوديو يصمّم إعلانات قابلة للعب وتجارب تفاعلية وألعابًا مخصّصة للعلامات التجارية.':'Lamha builds playable ads, interactive experiences, and custom games for brands.',
  'انتقل إلى أعمالنا':'Skip to our work',
  'استوديو لمحة':'Lamha Studio',
  'الصوت':'Sound','المؤثرات الصوتية':'Sound effects',
  'إعلان عادي':'A regular ad',
  'جارٍ تحميل موقع لمحة':'Loading the Lamha website',
  'إعلانات قابلة للعب':'Playable ads',
  'استوديو للتجارب التفاعلية':'Interactive experience studio',
  'إعلانك يستحقّ':'Your ad deserves',
  'أكثر من نظرة.':'more than a glance.',
  'مرّر للأسفل لنحوّله إلى إعلان تفاعلي':'Scroll down to turn it into an interactive ad',
  'لمحة':'Lamha',
  'القائمة الرئيسية':'Main navigation',
  'أعمالنا':'Work','الاستوديو':'Studio','تواصل معنا':'Contact',
  'الوضع الداكن':'Dark mode','تفعيل الوضع الداكن':'Switch to dark mode','تفعيل الوضع الفاتح':'Switch to light mode',
  'نحوّل إعلانك':'We make your ads','إلى تجربة تفاعلية':'interactive',
  'إعلانات قابلة للعب، ألعاب مخصّصة، وتجارب تفاعلية.':'Playable ads, custom games, and interactive experiences.',
  'جرّب إعلان تفاعلي':'Try a playable ad','عن لمحة':'About Lamha','من نحن':'About us','لا تكتفِ بالمشاهدة.':'Don’t just watch.','شارك.':'Play.',
  'نساعد علامتك التجارية على إشراك جمهورها في الإعلان. نبدأ بفكرة لعب بسيطة، ثم نطوّرها بالحركة والصوت بما يناسب جمهورك وقناة العرض.':'Give people a role in your campaign. We start with a simple game mechanic, then build it out with motion and sound for your audience and where they’ll play.',
  'قصة لمحة وإعلان':'The Story of Lamha and an Ad','لعبة لمحة وإعلان':'Lamha and an Ad game',
  'ابدأ اللعب':'Start game','إعلانك لا يمكن تجاهله!':"Your ad can’t be ignored!",'أعد اللعب':'Play again',
  'مرّر الصفحة أو استخدم الأسهم للوصول إلى لمحة.':'Scroll or use the arrow keys to reach Lamha.',
  'فعّل JavaScript لتشغيل اللعبة.':'Enable JavaScript to play the game.',
  'التمرير أو مفاتيح الأسهم للحركة ·':'Scroll or use the arrow keys to move ·',
  'لتشغيل الشاشة':'to turn on the screen','تحرّك يسارًا':'Move left','تحرّك يمينًا':'Move right',
  'تشغيل الشاشة':'Turn on screen','تخطَّ اللعبة':'Skip game','جارٍ تخطّي اللعبة…':'Skipping…',
  'التقى إعلان بلمحة.':'Ad has found Lamha.','تابع التمرير أو اضغط E (ث) لتشغيل الشاشة.':'Keep scrolling or press E to turn on the screen.',
  'تابع السير مع لمحة نحو الشاشة الكبيرة.':'Walk with Lamha toward the big screen.',
  'من واقع لمحة':'Lamha in action','يتغيّر المشهد':'The scene changes','عندما':'when you','تشارك':'join in',
  'مشهد من «لمحة وإعلان» يوضّح كيف تجذب المشاركة الانتباه: من إعلان لا يلتفت إليه أحد إلى مدينة تضيء من حوله.':'In this scene from Lamha and an Ad, a city goes from passing the ad by to lighting up when people take part.',
  'فيديو لمحة':'Lamha video','تشغيل فيديو لمحة':'Play Lamha video','إيقاف فيديو لمحة مؤقتًا':'Pause Lamha video',
  'خدماتنا':'Our services','تجارب مخصصة':'Experiences for','حسب المناسبة':'every occasion',
  'اختر أين تريد الوصول إلى جمهورك، وتعرّف على التجربة المناسبة لكل قناة عرض.':'Explore the right experience for wherever you want to reach your audience.',
  'أنواع التجارب':'Types of experiences','إعلان قابل للعب':'Playable ad','ضمن حملة إعلانية':'For an ad campaign',
  'تجربة تفاعلية':'Interactive experience','في فعالية أو متجر':'At an event or in a store',
  'لعبة مخصّصة':'Custom game','بهوية علامتك التجارية':'Built for your brand',
  'تجربة قصيرة على الهاتف':'A quick mobile experience','دع جمهورك يجرّب المنتج.':'Let people try your product.',
  'تفاعل بسيط يبرز ميزة المنتج داخل الإعلان قبل أن يتابع المستخدم التصفّح.':'One simple interaction lets people try a product feature before they scroll on.',
  'تجربة للفعاليات والمتاجر':'For events and retail','حوّل الزيارة إلى تجربة.':'Give visitors something to play.',
  'تحدٍّ قصير على شاشة تفاعلية أو جهاز لوحي، يشارك فيه الزائر ويحصل على نتيجة يمكنه الاحتفاظ بها.':'A short challenge on an interactive screen or tablet, with a result visitors can take with them.',
  'لعبة بهوية علامتك التجارية':'A game built for your brand','امنح جمهورك سببًا للعودة.':'Give players a reason to return.',
  'عالم وشخصيات وتحدّيات مستوحاة من منتجك، تشجّع الجمهور على إعادة اللعب.':'A world, characters, and challenges inspired by your product and designed to bring players back.',
  'خبرنا شو بدك تعلن، ووين بدك الناس تجرّبه.':'Tell us what you want to advertise and where people should experience it.',
  'المنتج أو العلامة التجارية':'Product or brand',
  'احكِ لنا عن فكرتك':'Tell us about your idea',
  'البريد الإلكتروني':'Email','اختياري':'Optional',
  'تنزيل ملخّص الطلب':'Download project brief',
  'معاينة مباشرة':'Live preview','ضوّي اللوحة':'Light up the billboard',
  'عرض على الموبايل':'Mobile campaign','عرض بفعالية':'Event display','لعبة للعلامة':'Branded game',
  'ضوّت اللوحة.':'The billboard lit up.',

  'ابدأ مشروعك':'Start a project','ما فكرة إعلانك':'What’s your ad idea','؟':'?',
  'افتح الباب للانتقال إلى صفحة التواصل داخل غرفة اجتماعات لمحة.':'Open the door to visit Lamha’s contact page, set inside our meeting room.',
  'افتح صفحة التواصل':'Open the contact page',
  'ورقة المشروع على الطاولة':'Project brief on the table',
  'دوّن فكرة إعلانك، والهدف منها، وأين تريد عرضها.':'Write down your ad idea, what it should achieve, and where you want it to run.',
  'وسائل التواصل على الشاشة':'Contact details on the screen',
  'قرّب على الشاشة للاطّلاع على تفاصيل التواصل مع لمحة.':'Zoom in on the screen to see how to get in touch with Lamha.',
  'حدّد المنتج والجمهور وقناة العرض. نبدأ بفكرة تفاعل تناسب هدفك، ونختبرها بنموذج أولي قبل تطوير التجربة.':'Tell us what you’re promoting, who it’s for, and where it will appear. We sketch an interaction around your goal and test it in a prototype before building.',
  'اطلب ديمو مجاني الآن':'Request a free demo now','يمكنك تنزيل الملخّص على جهازك دون إرساله تلقائيًا.':'Download the brief without sending it.',
  'العودة إلى الأعلى':'Back to top','ملخّص المشروع':'Project brief','إغلاق ملخّص المشروع':'Close project brief',
  'ما المنتج أو العلامة التجارية؟':'What’s the product or brand?','أين ستُعرض التجربة؟':'Where will the experience appear?',
  'ضمن حملة على الهواتف':'In a mobile campaign','لعبة مستقلّة للعلامة التجارية':'As a standalone branded game','لم تُحدَّد بعد':'Not decided yet',
  'ما الإجراء الذي تريد من الجمهور اتخاذه، أو الرسالة التي تريد أن يتذكّرها؟':'What should people do or remember after the experience?',
  'إرسال الطلب':'Send request','يُحفَظ الملخّص على جهازك ولا يُرسَل تلقائيًا.':'Your brief is saved to your device and isn’t sent automatically.'
 };
 const valid=x=>x==='en'||x==='ar';
 const pick=(requested,saved)=>valid(requested)?requested:valid(saved)?saved:'ar';
 Object.assign(en,{
  "استكشف الخطة": "Explore plan",
  "للحملات الرقمية": "For digital campaigns",
  "إعلان قابل للعب": "Playable ad",
  "خلّي الجمهور يجرّب ميزة من منتجك بدل ما يشوفها بس.": "Let people try a product feature instead of just watching.",
  "تفاعل واحد حول فكرة واضحة": "One interaction built around a clear idea",
  "تصميم للهواتف بهوية علامتك": "Mobile-first design in your brand identity",
  "نسخة حسب قناة النشر المتفق عليها": "Delivery tailored to the agreed channel",
  "استكشف خطة إعلان قابل للعب": "Explore plan: Playable ad",
  "إطلاق منتج جديد": "Product launch",
  "بدل عرض مواصفات المنتج، يجرّب الزائر إحدى ميزاته داخل الإعلان، ثم تظهر له دعوة لاتخاذ الخطوة التالية.": "Instead of reading specs, visitors try a feature inside the ad, then get a clear prompt for what to do next.",
  "للمتاجر والمعارض": "For stores and exhibitions",
  "تجربة للفعاليات": "Event experience",
  "حوّل الشاشة في موقعك إلى تجربة يشارك فيها الزوّار.": "Turn a screen at your venue into an experience visitors can join.",
  "سيناريو مناسب للمكان والجمهور": "An experience designed for the venue and audience",
  "واجهة تناسب الشاشة وطريقة التفاعل": "An interface tailored to the screen and input",
  "اختبار على إعداد العرض المتفق عليه": "Testing on the agreed display setup",
  "استكشف خطة تجربة للفعاليات": "Explore plan: Event experience",
  "جناح في معرض": "Exhibition booth",
  "يخوض الزائر تحدّيًا قصيرًا على شاشة الجناح، ثم تظهر نتيجته وتصبح الشاشة جاهزة للمشارك التالي.": "A visitor plays a short challenge on the booth screen, sees their result, and the screen resets for the next person.",
  "للعلامات التجارية": "For brands",
  "لعبة مخصّصة": "Custom game",
  "ابنِ لعبة تحمل هوية علامتك ولها سبب يخلي الناس ترجع تلعبها.": "Build a game that feels like your brand and gives people a reason to play again.",
  "فكرة لعب وشخصيات تناسب علامتك": "Game concept and characters tailored to your brand",
  "تحدّيات وتقدّم حسب نطاق المشروع": "Challenges and progression scoped to your project",
  "نسخة مُختبرة لقناة العرض المختارة": "A tested build for the chosen channel",
  "استكشف خطة لعبة مخصّصة": "Explore plan: Custom game",
  "لعبة قصيرة للعلامة": "Short branded game",
  "يخوض اللاعب تحدّيًا بشخصية من عالم العلامة، ويعيد المحاولة ليتجاوز نتيجته.": "Players take on a challenge with a character from your brand’s world, then replay to beat their score.",
  "تعرّف على خطط لمحة للإعلانات القابلة للعب وتجارب الفعاليات والألعاب المخصّصة.": "Explore Lamha’s plans for playable ads, event experiences, and custom games.",
  "خطط لمحة": "Lamha Plans",
  "العودة إلى موقع لمحة": "Back to Lamha",
  "استوديو لمحة": "Lamha Studio",
  "خيارات صفحة الخطط": "Plan page options",
  "العودة للموقع": "Back to the site",
  "إعلان يُلعب.": "An ad you can play.",
  "تجربة تُتذكّر.": "An experience you remember.",
  "اختر أين تريد أن يشارك جمهورك. لكل قناة خطة بداية، ونحدّد التفاصيل حسب مشروعك.": "Choose where you want people to take part. Each channel has a starting plan, and we tailor the scope to your project.",
  "مثال توضيحي": "Example in practice",
  "جهّز ملخّص هذه الخطة": "Prepare a brief for this plan",
  "نحدّد التكلفة والمدة بعد الاتفاق على نطاق المشروع.": "Cost and timing are set once we agree on the scope.",
  "العودة للقسم الأخير": "Back to the project section",
  "أو": "or",
  "تواصل معنا واطلب تجربة كاملة": "Get in touch for a full experience",
  "أنظر لخططنا": "Explore our plans"
});
 Object.assign(en,{
  "معلومات لمحة": "Lamha information",
  "الموقع": "Location",
  "دمشق، سوريا": "Damascus, Syria",
  "موقع نموذجي": "Example location",
  "أرقام التواصل": "Phone numbers",
  "أرقام نموذجية": "Example numbers",
  "تابع لمحة": "Follow Lamha",
  "روابط تُضاف لاحقًا": "Links coming later",
  "لمحة للتجارب التفاعلية": "Lamha Interactive Experiences"
});
 Object.assign(en,{'تجارب لمحة':'Lamha experiences'});
 Object.assign(en,{
  'تواصل مع لمحة | غرفة الاجتماعات':'Contact Lamha | The Meeting Room',
  'احكِ لنا عن مشروعك في غرفة اجتماعات لمحة.':'Tell us about your project in the Lamha meeting room.',
  'الصفحة الرئيسية':'Home',
  'الخطط':'Plans',
  'غرفة الاجتماعات':'The meeting room',
  'مكان لفكرتك.':'A place for your idea.',
  'إضاءة الطاولة':'Table light',
  'اسحب لتدوّر الغرفة':'Drag to rotate the room',
  'احكِ لنا عن مشروعك':'Tell us about your project',
  'إغلاق النموذج':'Close the form',
  'خلّينا نحكي':'Let’s talk',
  'عن مشروعك.':'about your project.',
  'خبرنا شو بدك تعلن. من هون منبلّش نحوله لتجربة الناس بتلعبها.':'Tell us what you’re promoting. We’ll find a way to turn it into something people can play.',
  'يحفظ الملخّص على جهازك من دون إرساله تلقائيًا.':'Saves the brief to your device without sending it.',
  'جارٍ تحميل غرفة الاجتماعات':'Loading the meeting room',
  'عن لمحة | الإعلان الذي لا يمكنك تجاهله':'About Lamha | The ad you can’t ignore',
  'لمحة استوديو يصمّم إعلانات قابلة للعب وتجارب تفاعلية. تعرّف علينا من خلال مسار حروف شعارنا.':'Lamha makes playable ads and interactive experiences. Get to know us by following the letters of our wordmark.',
  'تخطَّ الحركة واقرأ عن لمحة':'Skip the movement and read about Lamha',
  'مرّر لتدخل في حروف لمحة':'Scroll into the letters of Lamha','حروف لمحة':'The letters of Lamha',
  'اللام':'Lām','الميم':'Mīm','الحاء':'Ḥāʾ','التاء المربوطة':'Tāʾ marbūṭa',
  "هويتنا":"Who we are",
  "لمحة للإعلانات التفاعلية":"Lamha Interactive Ads",
  "لمحة استوديو يصمّم إعلانات قابلة للعب وألعابًا مخصّصة للعلامات التجارية والوكالات. نحوّل فكرة الحملة إلى تجربة يشارك فيها الجمهور.":"Lamha designs playable ads and custom games for brands and agencies. We turn campaign ideas into experiences that invite people to take part.",
  "قد يجرّب الجمهور ميزة في منتج، أو يتعرّف إلى استخدامه من خلال تحدٍّ قصير.":"A short challenge can let people try a product feature or discover how it works.",
  "منهجنا":"Our approach",
  "من الفكرة إلى التجربة":"From concept to prototype",
  "نحدّد معك هدف الحملة والجمهور الذي تخاطبه، ثم نصمّم تفاعلًا يترجم الرسالة إلى فعل بسيط.":"We define your goal and audience with you, then turn the message into a simple action people can take.",
  "نبني نموذجًا قابلًا للتجربة ونختبر وضوح الفكرة قبل الانتقال إلى التنفيذ الكامل.":"We build a playable prototype and test whether the idea comes across before production.",
  "التصميم والتنفيذ":"Design and development",
  "حركة تخدم الرسالة":"Motion with a purpose",
  "نستند إلى هوية علامتك في تصميم الصورة والحركة والصوت. ولكل تفاعل استجابة توضّح للمستخدم ما حدث وما يمكنه فعله بعد ذلك.":"Your brand informs the visuals, motion and sound. Each interaction makes it clear what happened and what the user can do next.",
  "نختبر سهولة الاستخدام والأداء على الأجهزة التي سيستخدمها جمهورك.":"We test usability and performance on the devices your audience will use.",
  "مجالات التطبيق":"Where it works",
  "تجارب تناسب جمهورك":"Designed for your audience",
  "نصمّم إعلانات قابلة للعب على الهاتف، وألعابًا لإطلاق المنتجات، وتجارب تفاعلية للفعاليات ونقاط البيع.":"We design playable mobile ads, product launch games and interactive experiences for events and retail.",
  "نختار الصيغة وفق هدف الحملة ومكان عرضها والوقت المتاح للتفاعل.":"We choose the format around the campaign goal, setting and time people have to engage.",
  "لتتعرف على حروف لمحة":"Explore Lamha, letter by letter",
  "العودة إلى البداية":"Back to the start",
  "أخبرنا عن مشروعك":"Tell us about your project"
 });
 Object.assign(en, {'معرض الخطط':'Plans gallery','مرّر أفقياً لاستكشاف الخطط':'Scroll sideways to explore the plans','السابق':'Previous','التالي':'Next'});
 Object.assign(en, {'صفحات الموقع':'Site pages'});
 Object.assign(en, {'افتح الموقع على الكمبيوتر لتجربة أفضل.':'Open the site on a desktop for the best experience.'});
 Object.freeze(en);
 const browser=typeof document!=='undefined';
 const root=browser?document.documentElement:null;
 const storage='lamha.language.v1';
 let language='ar',nodes=[],attrs=[],switches=[];
 function tr(ar,english){return language==='en'?(english??en[ar]??ar):ar;}
 function reflect(){
  root.lang=language;root.dir=language==='en'?'ltr':'rtl';
 }
 function langLinks(){
  for(const a of document.querySelectorAll('a[data-locale-link]')){
   const url=new URL(a.href);
   url.searchParams.set('lang',language);
   a.href=url.pathname+url.search+url.hash;
  }
 }
 function render(){
  langLinks();
  for(const [node,original] of nodes)node.data=language==='en'?original.replace(/\S(?:[\s\S]*\S)?/,s=>en[s]):original;
  for(const [node,name,ar] of attrs)node.setAttribute(name,tr(ar));
  const other=language==='ar'?'en':'ar';
  for(const button of switches){
   button.textContent=other==='en'?'English':'العربية';
   button.lang=other;button.dir=other==='en'?'ltr':'rtl';
   button.setAttribute('aria-label',tr('التبديل إلى الإنجليزية','Switch to Arabic'));
  }
 }
 function setup(){
  const managed='[data-i18n-managed],script,style';
  const walker=document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
  for(let n=walker.nextNode();n;n=walker.nextNode()){
   if(Object.hasOwn(en,n.data.trim())&&!n.parentElement.closest(managed))nodes.push([n,n.data]);
  }
  for(const el of document.querySelectorAll('[aria-label],[title],[placeholder],meta[name="description"]')){
   for(const name of ['aria-label','title','placeholder','content']){
    const value=el.getAttribute(name);
    if(value&&Object.hasOwn(en,value)&&!(el.matches('[data-i18n-managed]')&&name==='aria-label')&&!(el.id==='theme-toggle'&&name==='title'))attrs.push([el,name,value]);
   }
  }
  switches=[...document.querySelectorAll('[data-locale-switch]')];
  for(const button of switches){
   button.hidden=false;
   button.addEventListener('click',()=>{
    language=language==='ar'?'en':'ar';reflect();render();
    try{localStorage.setItem(storage,language);}catch{}
    const url=new URL(location.href);url.searchParams.set('lang',language);
    history.replaceState(history.state,'',url);
    window.dispatchEvent(new CustomEvent('lamha-language',{detail:language}));
   });
  }
  render();
  root.setAttribute('data-locale-ready','');
 }
 if(browser){
  let saved;try{saved=localStorage.getItem(storage);}catch{}
  language=pick(new URLSearchParams(location.search).get('lang'),saved);
  reflect();
 }
 return {en,pick,tr,setup,langLinks,isEnglish:()=>language==='en'};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LamhaLocale;
else document.addEventListener('DOMContentLoaded',LamhaLocale.setup,{once:true});
