
document.querySelectorAll('[data-ph-anim]').forEach(function(fig){
 var btn=fig.querySelector('[data-ph-pause]');if(!btn)return;
 btn.addEventListener('click',function(){var p=fig.classList.toggle('paused');
  btn.textContent=p?'▶ Play animation':'⏸ Pause animation';btn.setAttribute('aria-pressed',p);});
});
try{var k='tp-physics-progress-v1';var seen=JSON.parse(localStorage.getItem(k)||'[]');
 var slug=document.body.getAttribute('data-physics-lesson');
 if(slug&&seen.indexOf(slug)<0){seen.push(slug);localStorage.setItem(k,JSON.stringify(seen));}
 var el=document.getElementById('ph-progress');if(el)el.textContent=seen.length+' of 10 physics lessons visited on this device';
}catch(e){}
