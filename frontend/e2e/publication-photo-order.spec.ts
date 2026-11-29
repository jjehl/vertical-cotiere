import {test,expect,type Page} from '@playwright/test';

async function gallery(page:Page,count=3,canReorder=true){
  const image='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450"><rect width="600" height="450" fill="#446a55"/><rect width="300" height="450" fill="#cc4b27"/></svg>');
  const photos=Array.from({length:count},(_,index)=>({id:index+1,title:`Photo ${index+1}`,src:image,thumb:image,width:600,height:450}));
  let savedIds=photos.map(photo=>photo.id);let fail=false;const requests:number[][]=[];
  const angles=new Map<number,number>();
  const publication=()=>({slug:'photo-order-test',title:'Photos de la sortie',date:null,category:'Sortie',summary:'Test galerie',body:'La sortie du club.',bodyHtml:'',image,imageRotation:angles.get(savedIds[0]!),photoCount:count,meeting:null,attachments:[],photos:savedIds.map(id=>({...photos[id-1],rotation:angles.get(id)}))});
  await page.route('**/api/content',route=>route.fulfill({json:{publications:[publication()],activities:[],events:[],pages:[],timetable:null}}));
  await page.route('**/api/member/profile',route=>route.fulfill({json:{id:1,role:'contributor',firstName:'Camille',lastName:'Test',username:'photo.test',email:'photo@local.invalid'}}));
  await page.route('**/api/publications/photo-order-test',route=>route.fulfill({json:publication()}));
  await page.route('**/api/member/publications/photo-order-test/photos',async route=>{
    if(route.request().method()==='GET')return route.fulfill({json:{ids:[],canReorder}});
    const body=route.request().postDataJSON();requests.push(body.ids);
    if(fail)return route.fulfill({status:409,json:{statusMessage:'Les photos ont changé. Rechargez la publication.'}});
    expect(body.previousIds).toEqual(savedIds);savedIds=body.ids;
    for(const change of body.rotations||[]){
      expect(change.from).toBe(angles.get(change.id)??0);
      angles.set(change.id,change.to);
    }
    return route.fulfill({json:{ids:savedIds}});
  });
  async function open(){
    await page.goto('/connexion');
    await page.waitForFunction(()=>Boolean((document.querySelector('#__nuxt') as Element & {__vue_app__?:unknown})?.__vue_app__));
    await page.evaluate(()=>{
      const root=document.querySelector('#__nuxt') as Element & {__vue_app__:{config:{globalProperties:{$router:{push:(path:string)=>Promise<void>}}}}};
      return root.__vue_app__.config.globalProperties.$router.push('/vie-du-club/photo-order-test');
    });
    await expect(page.getByRole('heading',{name:'Photos de la sortie',exact:true})).toBeVisible();
    await expect(page.getByRole('button',{name:'Ajouter des photos ou vidéos',exact:true})).toBeEnabled();
  }
  await open();
  return {open,requests,setFail:(value:boolean)=>{fail=value;},order:()=>page.locator('.photo-grid img').evaluateAll(images=>images.map(image=>image.getAttribute('alt')))};
}

test('déplacer, annuler, enregistrer et retrouver l’ordre des photos',async({page})=>{
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  const ui=await gallery(page);
  const edit=page.getByRole('button',{name:'Réorganiser les photos',exact:true});
  await edit.click();
  await page.getByRole('button',{name:'Glisser la photo : Photo 1',exact:true}).dragTo(page.locator('.photo-grid figure').nth(2));
  expect(await ui.order()).toEqual(['Photo 2','Photo 3','Photo 1']);
  await page.getByRole('button',{name:'Annuler',exact:true}).click();
  expect(await ui.order()).toEqual(['Photo 1','Photo 2','Photo 3']);expect(ui.requests).toEqual([]);
  await edit.click();
  const first=page.getByRole('button',{name:'Mettre en premier : Photo 3',exact:true});await first.focus();await page.keyboard.press('Enter');
  expect(await ui.order()).toEqual(['Photo 3','Photo 1','Photo 2']);
  await page.getByRole('button',{name:'Enregistrer l’ordre',exact:true}).click();
  await expect(page.getByText('L’ordre des photos a été enregistré.',{exact:true})).toBeVisible();
  expect(ui.requests).toEqual([[3,1,2]]);
  await ui.open();expect(await ui.order()).toEqual(['Photo 3','Photo 1','Photo 2']);
  await edit.click();await page.getByRole('button',{name:'Reculer la photo : Photo 3',exact:true}).click();
  ui.setFail(true);await page.getByRole('button',{name:'Enregistrer l’ordre',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Les photos ont changé');
  await page.getByRole('button',{name:'Annuler',exact:true}).click();expect(await ui.order()).toEqual(['Photo 3','Photo 1','Photo 2']);
  await page.getByRole('button',{name:'Ouvrir la photo 1 : Photo 3',exact:true}).click();
  await expect(page.getByRole('dialog')).toBeVisible();await expect(page.getByRole('dialog').getByRole('img')).toHaveAttribute('alt','Photo 3');
  expect(errors).toEqual([]);
});

test('glisser directement une photo sur une autre, puis enregistrer son ordre',async({page})=>{
  const ui=await gallery(page);
  await page.getByRole('button',{name:'Réorganiser les photos',exact:true}).click();
  await page.getByRole('img',{name:'Photo 1',exact:true}).dragTo(page.getByRole('img',{name:'Photo 3',exact:true}),{timeout:3000});
  expect(await ui.order()).toEqual(['Photo 2','Photo 3','Photo 1']);
  await page.getByRole('img',{name:'Photo 1',exact:true}).dragTo(page.getByRole('img',{name:'Photo 2',exact:true}),{timeout:3000});
  expect(await ui.order()).toEqual(['Photo 1','Photo 2','Photo 3']);
  await page.getByRole('img',{name:'Photo 3',exact:true}).dragTo(page.getByRole('img',{name:'Photo 1',exact:true}),{timeout:3000});
  expect(await ui.order()).toEqual(['Photo 3','Photo 1','Photo 2']);
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button',{name:'Enregistrer l’ordre',exact:true}).click();
  await expect(page.getByText('L’ordre des photos a été enregistré.',{exact:true})).toBeVisible();
  expect(ui.requests).toEqual([[3,1,2]]);
  await ui.open();expect(await ui.order()).toEqual(['Photo 3','Photo 1','Photo 2']);
});

test('boutons sur mobile et déplacements entre les pages de la galerie',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const ui=await gallery(page,50);
  await page.getByRole('button',{name:'Réorganiser les photos',exact:true}).click();
  await page.getByRole('button',{name:'Reculer la photo : Photo 48',exact:true}).click();
  expect(await ui.order()).toEqual(['Photo 48','Photo 50']);
  await page.getByRole('button',{name:'Mettre en premier : Photo 48',exact:true}).click();
  expect((await ui.order())[0]).toEqual('Photo 48');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole('button',{name:'Enregistrer l’ordre',exact:true}).click();
  await expect(page.getByText('L’ordre des photos a été enregistré.',{exact:true})).toBeVisible();
  expect(ui.requests[0]).toHaveLength(50);expect(ui.requests[0]?.[0]).toBe(48);expect(new Set(ui.requests[0]).size).toBe(50);
});

test('la réorganisation reste réservée aux membres autorisés',async({page})=>{
  await gallery(page,3,false);
  await expect(page.getByRole('button',{name:'Réorganiser les photos',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:/Tourner à/})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Ouvrir la photo 1 : Photo 1',exact:true})).toBeEnabled();
});

test('tourner une photo, annuler, enregistrer puis retrouver son orientation dans la galerie, le diaporama et la couverture',async({page})=>{
  const ui=await gallery(page);
  const edit=page.getByRole('button',{name:'Réorganiser les photos'});
  const left=page.getByRole('button',{name:'Tourner à gauche : Photo 2'});
  const right=page.getByRole('button',{name:'Tourner à droite : Photo 2'});
  const photo=page.locator('.photo-grid img[alt="Photo 2"]');
  await edit.click();
  await left.click();
  await expect(photo).toHaveCSS('rotate','270deg');
  await page.getByRole('button',{name:'Annuler',exact:true}).click();
  await expect(photo).toHaveCSS('rotate','none');
  expect(ui.requests).toHaveLength(0);
  await edit.click();
  for(let i=0;i<4;i++)await right.click();
  await expect(page.getByRole('button',{name:'Enregistrer l’ordre'})).toBeDisabled();
  await right.click();
  await page.getByRole('button',{name:'Mettre en premier : Photo 2'}).click();
  await page.getByRole('button',{name:'Enregistrer les modifications'}).click();
  await expect(page.getByText('Les modifications des photos ont été enregistrées.')).toBeVisible();
  await ui.open();
  expect((await ui.order())[0]).toBe('Photo 2');
  await expect(photo).toHaveCSS('rotate','90deg');
  await page.getByRole('button',{name:'Ouvrir la photo 1 : Photo 2'}).click();
  const dialog=page.getByRole('dialog');
  const img=dialog.getByRole('img');
  const area=dialog.locator('.photo-viewport');
  await expect(img).toHaveCSS('transform','matrix(0, 1, -1, 0, 0, 0)');
  const imageBox=(await img.boundingBox())!,frame=(await area.boundingBox())!;
  for(const key of ['x','y','width','height'] as const)expect(imageBox[key]).toBeCloseTo(frame[key],1);
  await img.hover();
  await page.mouse.wheel(0,-200);
  await expect.poll(async()=>await img.evaluate(el=>new DOMMatrixReadOnly(getComputedStyle(el).transform).b)).toBeGreaterThan(1);
  await dialog.getByRole('button',{name:'Suivante →'}).click();
  await expect(img).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, 0)');
  await page.keyboard.press('Escape');
  await page.getByRole('link',{name:'← La vie du club'}).click();
  await expect(page.locator('.publication-card img').first()).toHaveCSS('rotate','90deg');
});

test('une photo seule peut être redressée sur mobile sans réordonner la galerie',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const ui=await gallery(page,1);
  await page.getByRole('button',{name:'Orienter la photo'}).click();
  await page.getByRole('button',{name:'Tourner à gauche : Photo 1'}).click();
  const preview=page.locator('.photo-grid .album-preview');
  const box=(await preview.boundingBox())!;
  expect(box.height/box.width).toBeCloseTo(4/3,1);
  await page.getByRole('button',{name:'Enregistrer les modifications'}).click();
  await expect(page.getByText('Les modifications des photos ont été enregistrées.')).toBeVisible();
  await ui.open();
  await expect(preview.locator('img')).toHaveCSS('rotate','270deg');
});
