/* Progressive enhancement: this filters only the visible homepage materials, not the full site. */
(()=>{'use strict';
 const root=document.querySelector('[data-docway-home]');if(!root)return;
 const form=root.querySelector('.home-search');const field=root.querySelector('#home-search-input');
 const cards=[...root.querySelectorAll('#materials .article-card')];
 if(!form||!field||!cards.length)return;
 // The homepage form is a local visual filter; full-site search remains the Publii search plugin.
 form.addEventListener('submit',event=>{event.preventDefault();
   const needle=field.value.trim().normalize('NFKC').toLocaleLowerCase('uk-UA');
   let count=0;cards.forEach(card=>{const text=(card.dataset.search||card.textContent||'').normalize('NFKC').toLocaleLowerCase('uk-UA');
     const match=!needle||text.includes(needle);card.hidden=!match;if(match)count++;});
   let status=root.querySelector('#dw-home-search-status');
   if(!status){status=document.createElement('p');status.id='dw-home-search-status';status.setAttribute('role','status');form.insertAdjacentElement('afterend',status);}
   status.textContent=needle?'Знайдено серед матеріалів на головній: '+count:'Показано всі матеріали на головній: '+count;
 });
})();
