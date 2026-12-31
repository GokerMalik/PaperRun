import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PDFDocument, PDFName, PDFNumber, degrees } from 'pdf-lib';
import { validatePaper, MM_PER_UNIT } from '../src/lib/paper.ts';
import { Run } from '../src/lib/run.ts';
import { supportsMobileRun } from '../src/lib/device.ts';
const near = (a:number,b:number) => assert.ok(Math.abs(a-b)<1e-7, `${a} differs from ${b}`);
test('bundled story has six real A4 pages', async()=>{const bytes=await readFile(new URL('../public/samples/the-tortoise-and-the-hare.pdf',import.meta.url));const result=await validatePaper(bytes);assert.ok(Math.abs(result.totalMm-1782)<0.001);assert.equal(result.pages.length,6);for(const page of result.pages){assert.ok(Math.abs(page.widthMm-210)<0.001);assert.ok(Math.abs(page.heightMm-297)<0.001);}});
test('mixed sizes, rotation and UserUnit are measured individually', async()=>{const d=await PDFDocument.create();d.addPage([72,144]);const p=d.addPage([72,144]);p.setRotation(degrees(90));p.node.set(PDFName.of('UserUnit'),PDFNumber.of(2));const r=await validatePaper(await d.save());near(r.pages[0].heightMm,50.8);near(r.pages[1].heightMm,50.8);near(r.pages[1].widthMm,101.6);near(r.totalMm,101.6);});
test('valid inherited MediaBox is accepted',async()=>{const d=await PDFDocument.create();const p=d.addPage([72,144]);const box=p.node.get(PDFName.of('MediaBox'))!;p.node.Parent()!.set(PDFName.of('MediaBox'),box);p.node.delete(PDFName.of('MediaBox'));const r=await validatePaper(await d.save());near(r.totalMm,50.8);});
test('one missing page size rejects whole document, without viewer fallback',async()=>{const d=await PDFDocument.create();d.addPage([72,144]);const p=d.addPage([72,144]);p.node.delete(PDFName.of('MediaBox'));await assert.rejects(validatePaper(await d.save()),/Page 2: missing/);});
test('zero size, invalid unit and rotation are rejected',async()=>{for(const kind of ['size','unit','rotation']){const d=await PDFDocument.create();const p=d.addPage([72,144]);if(kind==='size')p.node.set(PDFName.of('MediaBox'),d.context.obj([0,0,0,144]));if(kind==='unit')p.node.set(PDFName.of('UserUnit'),PDFNumber.of(0));if(kind==='rotation')p.node.set(PDFName.of('Rotate'),PDFNumber.of(23));await assert.rejects(validatePaper(await d.save()),/Page 1:/);}});
test('CropBox never shortens paper distance',async()=>{const d=await PDFDocument.create();const p=d.addPage([72,144]);p.setCropBox(10,10,20,20);const result=await validatePaper(await d.save());near(result.totalMm,144*MM_PER_UNIT);const copy=await PDFDocument.load(result.renderBytes);near(copy.getPage(0).getCropBox().height,144);});
test('downward lanes are measured consistently and reverse jitter adds nothing',()=>{const a=new Run([1000]),b=new Run([1000]);a.resume(0);b.resume(0);a.begin(1,0,200);b.begin(1,1,200);a.move(1,296,1000);for(let y=201;y<=296;y++)b.move(1,y,1000);near(a.distance,25.4);near(a.distance,b.distance);a.move(1,250,1100);a.move(1,296,1200);near(a.distance,25.4);});
test('repeating a lane slides without advancing and overlapping touches are ignored', () => {
  const run = new Run([30, 100]);
  run.resume(0);
  assert.ok(run.begin(1, 0, 100));
  assert.equal(run.begin(2, 1, 100), false);
  run.move(2, 196, 500);
  near(run.distance, 0);
  run.move(1, 196, 1000);
  run.end(1);
  near(run.lateral, 0);
  assert.ok(run.begin(3, 0, 100));
  run.move(3, 175, 1100);
  near(run.lateral, -0.075);
  run.move(3, 150, 1200);
  run.move(3, 250, 1300);
  run.end(3);
  near(run.lateral, -0.15);
  near(run.distance, 25.4);
  assert.equal(run.splits.length, 0);
  near(run.speed(2000), 0);
  assert.ok(run.begin(4, 1, 100));
  run.move(4, 196, 2100);
  near(run.distance, 50.8);
  near(run.lateral, -0.15);
  assert.equal(run.splits.length, 1);
});

test('both edges stop sliding and switching lanes lets the runner leave the edge', () => {
  const run = new Run([100]);
  run.resume(0);
  let id = 0;
  function swipe(side: number, pixels: number) {
    assert.ok(run.begin(++id, side, 0));
    run.move(id, pixels, id * 100);
    run.end(id);
  }
  swipe(1, 96);
  swipe(1, 150);
  near(run.lateral, 0.15);
  for (let i = 1; i < 7; i++) swipe(1, 150);
  near(run.lateral, 1);
  swipe(1, 100);
  near(run.lateral, 1);
  run.pause(id * 100 + 10);
  run.resume(id * 100 + 50);
  swipe(0, 96);
  near(run.lateral, 1);
  swipe(0, 150);
  near(run.lateral, 0.85);
  for (let i = 0; i < 13; i++) swipe(0, 150);
  near(run.lateral, -1);
  near(run.distance, 50.8);
});
test('pause counts toward total time and page splits; finish freezes the clock',()=>{const r=new Run([10,20]);r.resume(100);r.advance(10,1100);r.pause(2100);near(r.time(9999),9899);assert.equal(r.begin(1,0,100),false);r.advance(20,9999);near(r.distance,10);near(r.speed(9999),0);r.resume(10100);r.advance(999,11100);near(r.distance,30);near(r.time(99999),11000);assert.equal(r.splits.length,2);near(r.splits[1].seconds,10);near(r.splits.reduce((a,b)=>a+b.seconds,0),11);r.resume(100000);near(r.time(200000),11000);});
test('wall time includes phone sleep without animation frames or samples',()=>{const r=new Run([100]);near(r.time(1000),0);r.resume(1000);r.pause(2000);near(r.time(62000),61000);r.resume(62000);r.advance(100,63000);near(r.time(99000),62000);near(r.distance/r.time(99000)*3.6,100/62000*3.6);});
test('repeated pause and resume never reset the race clock',()=>{const r=new Run([100]);r.resume(0);r.pause(1000);r.pause(2000);r.resume(4000);r.resume(5000);r.pause(6000);near(r.time(7000),7000);r.resume(8000);r.advance(100,10000);near(r.time(20000),10000);});
test('phones and tablets are accepted, including iPad desktop mode',()=>{for(const signals of [{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile',platform:'iPhone',maxTouchPoints:5},{userAgent:'Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile',platform:'Linux armv8l',maxTouchPoints:5,mobileHint:true},{userAgent:'Mozilla/5.0 (Linux; Android 15; Tablet)',platform:'Linux armv8l',maxTouchPoints:5,mobileHint:false},{userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Safari',platform:'MacIntel',maxTouchPoints:5}])assert.equal(supportsMobileRun(signals),true);});
test('PCs are rejected even with touchscreens; touch is required on mobile',()=>{for(const signals of [{userAgent:'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',platform:'Win32',maxTouchPoints:10,mobileHint:false},{userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)',platform:'MacIntel',maxTouchPoints:0},{userAgent:'Mozilla/5.0 (X11; Linux x86_64)',platform:'Linux x86_64',maxTouchPoints:10},{userAgent:'Mozilla/5.0 (iPhone) Mobile',platform:'iPhone',maxTouchPoints:0,mobileHint:true}])assert.equal(supportsMobileRun(signals),false);});
test('idle speed decays to zero and cancelled strokes release',()=>{const r=new Run([1000]);r.resume(0);r.begin(1,0,100);r.move(1,4,1000);r.end(1);r.sample(2000);near(r.speed(3000),0);assert.equal(r.begin(2,1,100),true);r.end(2);assert.equal(r.begin(3,1,100),true);});

test('the runner leads with the swiped foot, independent of pointer event frequency', () => {
  const left = new Run([10, 100]);
  const right = new Run([10, 100]);
  left.resume(0);
  right.resume(0);
  left.begin(1, 0, 0);
  right.begin(2, 1, 0);
  left.move(1, 120, 120);
  for (let y = 1; y <= 120; y++) right.move(2, y, y);
  assert.ok(left.footLead > 0.5);
  near(left.footLead, -right.footLead);

  left.end(1);
  left.begin(2, 1, 0);
  left.move(2, 120, 240);
  assert.ok(left.footLead < -0.5);
});

test('the runner holds its pose until another movement earns distance', () => {
  const run = new Run([100]);
  run.resume(0);
  run.begin(1, 0, 100);
  run.move(1, 150, 100);
  const pose = run.footLead;
  run.move(1, 120, 200);
  run.move(1, 150, 300);
  run.move(2, 250, 400);
  run.end(1);
  assert.equal(run.begin(2, 0, 100), true);
  run.move(2, 250, 500);
  run.end(2);
  run.begin(3, 1, 100);
  run.end(3);
  run.sample(1000);
  run.pause(2000);
  run.move(3, 250, 3000);
  run.resume(4000);
  near(run.footLead, pose);
});

test('laser overlap uses the body and solid beam, including at the paper edges', () => {
  const run = new Run([300]);
  run.resume(0);
  run.advance(120, 1000);
  for (const side of [-1, 0, 1]) {
    run.lateral = side;
    const center = side * 129; // 300px paper minus the 42px sprite
    near(run.runnerOffset(300), center);
    assert.equal(run.laserHit(center - 14, 300, 1100), false);
    assert.equal(run.laserHit(center + 13.5, 300, 1200), true);
    near(run.lateral, side);
  }
  near(run.distance, 60);
  near(run.speed(1800), 0);
});

test('knockback stops at the start and ignores paused or completed runs', () => {
  const run = new Run([100]);
  assert.equal(run.laserHit(0, 300, 0), false);
  run.resume(0);
  run.advance(7, 100);
  run.pause(200);
  assert.equal(run.laserHit(0, 300, 300), false);
  run.resume(400);
  assert.equal(run.laserHit(0, 300, 500), true);
  near(run.distance, 0);
  assert.deepEqual(run.lastHit, { at: 500, mm: 7 });
  run.advance(100, 1000);
  assert.equal(run.laserHit(0, 300, 1100), false);
  near(run.distance, 100);
});

test('rerunning completed pages adds time only to the next unfinished page', () => {
  const run = new Run([50, 10, 5, 40]);
  run.resume(0);
  run.advance(50, 1000);
  run.advance(10, 1500);
  run.advance(10, 2000);
  const completed = run.splits.map(split => ({ ...split }));
  run.laserHit(0, 300, 2500);
  near(run.distance, 50);
  assert.deepEqual(run.splits, completed);
  run.advance(10, 4000);
  run.advance(5, 5000);
  assert.deepEqual(run.splits, completed);
  run.advance(40, 7000);
  assert.deepEqual(run.splits.map(s => s.seconds), [1, 0.5, 0.5, 5]);
  assert.deepEqual(run.splits.map(s => s.mm), [50, 10, 5, 40]);
  near(run.distance, 105);
  near(run.time(8000), 7000);
});

test('a hit slides across a page boundary while applying the penalty immediately', () => {
  const run = new Run([100, 100]);
  run.resume(0);
  run.advance(110, 900);
  run.laserHit(0, 300, 1000);
  near(run.distance, 90);
  near(run.displayDistance(1000), 110);
  assert.ok(run.displayDistance(1100) > 100);
  near(run.displayDistance(1180), 95);
  near(run.displayDistance(1360), 90);
  near(run.displayDistance(2000), 90);
});

test('overlapping hits keep the slide continuous and restart the forward lock', () => {
  const run = new Run([200]);
  run.resume(0);
  run.advance(100, 900);
  run.laserHit(0, 300, 1000);
  const midSlide = run.displayDistance(1100);
  run.laserHit(0, 300, 1100);
  near(run.displayDistance(1100), midSlide);
  near(run.distance, 60);
  run.advance(5, 1459);
  near(run.distance, 60);
  run.advance(5, 1460);
  near(run.displayDistance(1460), 65);
  near(run.distance, 65);
});

test('a running swipe cannot cancel knockback or bank distance for later', () => {
  const run = new Run([200]);
  run.resume(0);
  run.begin(1, 0, 0);
  run.move(1, 96, 900);
  const pose = run.footLead;
  run.laserHit(0, 300, 1000);
  run.move(1, 192, 1100);
  run.move(1, 240, 1359);
  near(run.distance, 5.4);
  near(run.footLead, pose);
  run.move(1, 264, 1360);
  near(run.distance, 5.4 + 6.35);
});

test('sideways dodges still work while alternating swipes cannot fight a hit', () => {
  const run = new Run([200]);
  run.resume(0);
  run.advance(80, 900);
  run.laserHit(0, 300, 1000);
  for (const [id, side] of [[1, 0], [2, 1], [3, 0], [4, 0]]) {
    run.begin(id, side, 0);
    run.move(id, 150, 1000 + id * 75);
    run.end(id);
  }
  near(run.distance, 60);
  near(run.lateral, -0.15);
});
