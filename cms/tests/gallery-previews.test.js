const {test} = require('node:test');
const assert = require('node:assert/strict');
const {thumbnailFormat, imageSrcset} = require('../src/lib/media-urls');
const {publicationDto} = require('../src/lib/publication-dto');

test('une miniature Piwigo trop étroite utilise le portrait original, même via le lien direct', () => {
  const file = {id:1262, hash:'vc-piwigo-1457', width:930, height:2016, formats:{
    small:{url:'/small.jpg', width:554, height:1200},
    thumbnail:{url:'/piwigo.jpg', width:199, height:432},
  }};
  assert.equal(thumbnailFormat(file), undefined);
  const [photo] = publicationDto({photos:[file]}, {detail:true}).photos;
  assert.equal(photo.src, '/media/1262');
  assert.equal(photo.srcset, undefined);
});

test('la grille propose la variante assez haute pour un paysage et tient compte de la rotation JPEG', () => {
  const large = {url:'/large.jpg', width:1440, height:648};
  const file = {id:42, hash:'vc-gallery-123', width:4080, height:1836, formats:{
    small:{url:'/small.jpg', width:880, height:396}, large,
  }};
  assert.equal(thumbnailFormat(file), large);
  const [photo] = publicationDto({photos:[file]}, {detail:true}).photos;
  assert.equal(photo.srcset, '/media/42?variant=thumbnail 1440w, /media/42 4080w');
  file.formats.large = {...large, width:972, height:2160};
  assert.equal(imageSrcset(file), '/media/42?variant=thumbnail 972w, /media/42 1836w');
});

test('un nouveau téléversement choisit la plus petite version nette du même cadrage', () => {
  const medium = {url:'/medium.jpg', width:750, height:500};
  const file = {id:7, width:1800, height:1200, formats:{
    large:{url:'/large.jpg', width:1000, height:667},
    square:{url:'/square.jpg', width:690, height:690},
    small:{url:'/small.jpg', width:500, height:333},
    medium,
  }};
  assert.equal(thumbnailFormat(file), medium);
  const album = publicationDto({coverImage:file, photos:[file]}, {detail:true});
  assert.equal(album.imageSrcset, '/media/7?variant=thumbnail 750w, /media/7 1800w');
  assert.equal(album.photos[0].srcset, album.imageSrcset);
});

test('le site utilise l’original en l’absence de variante utilisable', () => {
  for (const formats of [undefined, {thumbnail:{url:'/thumb.jpg', width:156, height:156}}]) {
    const photo = {id:9, width:320, height:240, formats};
    assert.equal(thumbnailFormat(photo), undefined);
    assert.equal(imageSrcset(photo), undefined);
  }
});

test('la vignette suit la première photo après réorganisation, y compris avec une couverture importée', () => {
  const old = {id:12};
  const first = {id:15, alternativeText:'Au sommet', focalPoint:{x:25,y:80},
    width:2000, height:1200, formats:{small:{url:'/small.jpg', width:800, height:480}}};
  const row = {photos:[first,old], coverImage:old, meeting:{start:'2026-11-15T12:00:00Z'}};
  const album = publicationDto(row, {detail:true});
  assert.equal(album.image, album.photos[0].src);
  assert.equal(album.imageSrcset, album.photos[0].srcset);
  assert.equal(album.imageAlt, 'Au sommet');
  assert.equal(album.imagePosition, '25% 80%');
  assert.equal(album.meeting.image, '/media/12');
  assert.equal(publicationDto({...row, photos:[old,first]}).image, '/media/12');
  assert.equal(publicationDto({...row, photos:[]}).image, '/media/12');
});

test('la vignette d’une archive suit la première photo de la galerie ou du texte illustré', () => {
  const linked = {id:4}, inline = {id:5}, inGallery = {id:6};
  const row = {body:'Archive', legacyBody:'Archive', coverImage:linked,
    legacyHtml:'<a href="/media/4">Résultats</a><img src="/media/5">'};
  assert.equal(publicationDto({...row, photos:[linked,inline,inGallery]}).image, '/media/6');
  assert.equal(publicationDto({...row, photos:[linked,inline]}).image, '/media/5');
});
