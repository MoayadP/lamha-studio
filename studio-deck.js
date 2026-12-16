'use strict';

const LamhaDeck=(()=>{
 const ingredients=['espresso','milk','foam'], routes=[{coin:0,block:2},{coin:2,block:0},{coin:1,block:2}];
 const chooseCoffee=(step,choice)=>ingredients[step]===choice?step+1:step;
 const chooseLane=(step,lane)=>routes[step]?.coin===lane?step+1:step;
 const services={
  ad:['تجربة قصيرة على الهاتف','دع جمهورك يجرّب المنتج.','تفاعل بسيط يبرز ميزة المنتج داخل الإعلان قبل أن يتابع المستخدم التصفّح.'],
  event:['تجربة للفعاليات والمتاجر','حوّل الزيارة إلى تجربة.','تحدٍّ قصير على شاشة تفاعلية أو جهاز لوحي، يشارك فيه الزائر ويحصل على نتيجة يمكنه الاحتفاظ بها.'],
  game:['لعبة بهوية علامتك التجارية','امنح جمهورك سببًا للعودة.','عالم وشخصيات وتحدّيات مستوحاة من منتجك، تشجّع الجمهور على إعادة اللعب.']
 };
 function mount(root=document.querySelector('.studio-deck')){
  if(!root)return;
  const get=sel=>root.querySelector(sel), all=sel=>Array.from(root.querySelectorAll(sel));
  if('IntersectionObserver' in window&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   root.classList.add('deck-motion');
   const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('deck-seen');reveal.unobserve(entry.target);}
   },{threshold:.12});
   all('.deck-enter').forEach(el=>reveal.observe(el));
  }
  if(get('[data-case-panel]'))mountWork(get,all);
  const tabs=all('[data-service]'),servicePanel=get('#service-panel');
  function selectService(tab,focus=false){
   for(const button of tabs){const active=button===tab;button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;}
   const name=tab.dataset.service,[kicker,title,description]=services[name].map(value=>LamhaLocale.tr(value));
   servicePanel.dataset.activeService=name;servicePanel.setAttribute('aria-labelledby',tab.id);
   get('[data-service-kicker]').textContent=kicker;get('[data-service-heading]').textContent=title;get('[data-service-description]').textContent=description;
   if(focus)tab.focus();
  }
  const syncService=()=>{const active=tabs.find(tab=>tab.getAttribute('aria-selected')==='true');if(active)selectService(active);};
  window.addEventListener('lamha-language',syncService);
  syncService();
  for(const [i,tab] of tabs.entries()){
   tab.addEventListener('click',()=>selectService(tab));
   tab.addEventListener('keydown',e=>{
    let n=i;
    if(e.key==='ArrowDown'||e.key===(LamhaLocale.isEnglish()?'ArrowRight':'ArrowLeft'))n++;
    else if(e.key==='ArrowUp'||e.key===(LamhaLocale.isEnglish()?'ArrowLeft':'ArrowRight'))n--;
    else if(e.key==='Home')n=0;
    else if(e.key==='End')n=tabs.length-1;
    else return;
    e.preventDefault();selectService(tabs[(n+tabs.length)%tabs.length],true);
   });
  }
 }
 function mountWork(get,all){
  const caseButtons=all('[data-case]'),cases=all('[data-case-panel]');
  for(const button of caseButtons)button.addEventListener('click',()=>{
   for(const node of caseButtons)node.setAttribute('aria-pressed',String(node===button));
   for(const panel of cases)panel.hidden=panel.dataset.casePanel!==button.dataset.case;
  });
  const coffee=get('.coffee-media'), feedback=get('[data-coffee-feedback]'), coffeeReset=get('[data-coffee-reset]'), coffeeButtons=all('[data-ingredient]');
  let coffeeStep=0;
  const coffeeText=['ابدأ بالإسبريسو.','أضف الحليب الآن.','أضف الرغوة أخيرًا.','قهوتك جاهزة!'];
  function showCoffee(){
   coffee.dataset.coffeeStep=coffeeStep;
   feedback.textContent=coffeeText[coffeeStep];
   coffeeReset.hidden=coffeeStep!==3;
   for(const button of coffeeButtons)button.disabled=coffeeStep===3;
  }
  for(const button of coffeeButtons)button.addEventListener('click',()=>{
   const next=chooseCoffee(coffeeStep,button.dataset.ingredient);
   if(next===coffeeStep){feedback.textContent='ليست الخطوة المطلوبة الآن. '+coffeeText[coffeeStep];return;}
   coffeeStep=next;showCoffee();
   if(coffeeStep===3)coffeeReset.focus({preventScroll:true});
  });
  coffeeReset.addEventListener('click',()=>{coffeeStep=0;showCoffee();coffeeButtons[0].focus({preventScroll:true});});
  const delivery=get('.delivery-media'),deliveryFeedback=get('[data-delivery-feedback]'),deliveryReset=get('[data-delivery-reset]'),laneButtons=all('[data-lane-button]');
  let deliveryStep=0,lane=1,bump;
  const markerX=[160,260,360],riderX=[143,260,377];
  function showDelivery(){
   delivery.dataset.deliveryStep=deliveryStep;
   delivery.dataset.lane=lane;
   delivery.style.setProperty('--rider-x',riderX[lane]+'px');
   if(routes[deliveryStep]){
    delivery.style.setProperty('--coin-x',markerX[routes[deliveryStep].coin]+'px');
    delivery.style.setProperty('--obstacle-x',markerX[routes[deliveryStep].block]+'px');
   }
   for(const button of laneButtons)button.disabled=deliveryStep===3;
   deliveryReset.hidden=deliveryStep!==3;
  }
  for(const button of laneButtons)button.addEventListener('click',()=>{
   lane=Number(button.dataset.laneButton);
   const next=chooseLane(deliveryStep,lane);
   clearTimeout(bump);delivery.removeAttribute('data-hit');
   if(next===deliveryStep){
    deliveryFeedback.textContent=routes[deliveryStep].block===lane?'يوجد عائق في هذا المسار. جرّب المسار الذهبي.':'المسار خالٍ. ابحث عن القطعة الذهبية.';
    if(routes[deliveryStep].block===lane){delivery.setAttribute('data-hit','');bump=setTimeout(()=>delivery.removeAttribute('data-hit'),330);}
   }else{
    deliveryStep=next;
    deliveryFeedback.textContent=deliveryStep===3?'تم تسليم الطلب.':'جمعتَ '+['٠','١','٢'][deliveryStep]+' من ٣. ابحث عن القطعة التالية.';
   }
   showDelivery();
   if(deliveryStep===3)deliveryReset.focus({preventScroll:true});
  });
  deliveryReset.addEventListener('click',()=>{deliveryStep=0;lane=1;showDelivery();deliveryFeedback.textContent='اختر المسار الذي يحتوي على القطعة الذهبية.';laneButtons[0].focus({preventScroll:true});});
  showDelivery();
 }
 return {chooseCoffee,chooseLane,mount};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=LamhaDeck;
else LamhaDeck.mount();
