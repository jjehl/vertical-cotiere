// Run with the disposable MEMBER_UI_FIXTURE on stdin and its local Nuxt server.
const fs=require('node:fs');
const path=require('node:path');
const {chromium,expect}=require('@playwright/test');
const origin='http://127.0.0.1:3107';
(async()=>{
  const fixture=JSON.parse(fs.readFileSync(0,'utf8'));
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    const credentials=fixture.directoryAdmin;
    const login=await page.request.post(origin+'/api/member/login',{headers:{Origin:origin},data:{email:credentials.email,password:credentials.password}});
    expect(login.ok()).toBeTruthy();
    const albumPath='/vie-du-club/'+fixture.communitySlug;
    await page.goto(origin+albumPath);
    const input=page.getByLabel('Choisir des photos ou des vidéos à ajouter à la publication');
    const files=['album.webm','album.mp4'].map(name=>path.join(__dirname,'../../cms/tests/fixtures',name));
    await input.setInputFiles(files);
    await expect(page.getByRole('status')).toContainText('2 fichiers ont été ajoutés');
    await page.getByRole('button',{name:'Réorganiser l’album'}).click();
    await page.getByRole('button',{name:'Mettre en premier : album.webm'}).click();
    await page.getByRole('button',{name:'Enregistrer l’ordre'}).click();
    await expect(page.getByText('L’ordre des photos a été enregistré.')).toBeVisible();

    await page.goto(origin+'/vie-du-club');
    const card=page.locator('.publication-card').filter({hasText:'2 vidéos'}).first();
    await expect(card.locator('video')).toBeVisible();
    await card.click();
    await expect(page).toHaveURL(origin+albumPath);
    const visitor=await browser.newPage({viewport:{width:390,height:844}});
    await visitor.goto(origin+albumPath);
    await expect(visitor.getByRole('button',{name:'Ajouter des photos ou vidéos'})).toHaveCount(0);
    for(const filename of ['album.webm','album.mp4']){
      await visitor.getByRole('button',{name:new RegExp('Ouvrir la vidéo .*'+filename)}).click();
      const dialog=visitor.getByRole('dialog',{name:'Lecture de la vidéo'});
      const player=dialog.locator('video');
      await expect.poll(()=>player.evaluate(el=>el.readyState)).toBeGreaterThan(0);
      await player.evaluate(el=>{el.muted=true;return el.play();});
      await expect.poll(()=>player.evaluate(el=>el.currentTime)).toBeGreaterThan(0);
      await player.evaluate(el=>{el.pause();el.currentTime=1;});
      await expect.poll(()=>player.evaluate(el=>el.currentTime)).toBeCloseTo(1);
      const partial=await visitor.request.get(origin+await player.getAttribute('src'),{headers:{Range:'bytes=0-31'}});
      expect(partial.status()).toBe(206);
      expect((await partial.body()).length).toBe(32);
      if(filename==='album.webm'){
        await dialog.getByRole('button',{name:'Suivante →'}).click();
        await expect(visitor.getByRole('dialog').getByRole('img')).toBeVisible();
        await visitor.getByRole('dialog').getByRole('button',{name:'← Précédente'}).click();
      }
      await dialog.getByRole('button',{name:'Fermer la vidéo'}).click();
      const tile=page.locator('.photo-grid figure').filter({has:page.getByRole('button',{name:new RegExp('Ouvrir la vidéo .*'+filename)})});
      await tile.getByRole('button',{name:'Supprimer cette vidéo'}).click();
      await tile.getByRole('button',{name:'Confirmer'}).click();
      await expect(tile).toHaveCount(0);
    }
    console.log('OK : envoi MP4 et WebM, couverture vidéo, lecture publique sur mobile, avance, navigation et suppression.');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
