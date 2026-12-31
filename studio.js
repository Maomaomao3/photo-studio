const cdn='https://cdn.jsdelivr.net/npm/';
let segmenter;
async function renderPhoto(blob){
 const width=+$('width').value,height=+$('height').value,color=$('color').value;
 const pic=await createImageBitmap(blob),canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d'),s=Math.max(width/pic.width,height/pic.height);
 const draw=img=>ctx.drawImage(img,(width-pic.width*s)/2,(height-pic.height*s)/2,pic.width*s,pic.height*s);
 if(color!=='keep'){
 $('message').textContent='正在加载人像模型并换底，首次使用需要联网…';
 try{
 const base=cdn+'@mediapipe/tasks-vision@0.10.14';
 const {FilesetResolver,ImageSegmenter}=await import(base+'/vision_bundle.mjs');
 segmenter??=await ImageSegmenter.createFromOptions(await FilesetResolver.forVisionTasks(base+'/wasm'),{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite'},runningMode:'IMAGE',outputConfidenceMasks:true});
 const result=segmenter.segment(pic),m=result.confidenceMasks[0],a=m.getAsFloat32Array();
 const mask=document.createElement('canvas');mask.width=m.width;mask.height=m.height;
 const c=mask.getContext('2d'),im=c.createImageData(m.width,m.height);
 for(let i=0;i<a.length;i++)im.data[i*4+3]=(a[i]-.15)*364;
 c.putImageData(im,0,0);result.close();draw(mask);ctx.globalCompositeOperation='source-in';
 }catch{throw Error('人像模型加载或处理失败，请重试或选择保留原背景。')}
 }
 draw(pic);pic.close();ctx.globalCompositeOperation='destination-over';
 ctx.fillStyle={white:'#fff',red:'#d92330',blue:'#438edb'}[color]||'#fff';ctx.fillRect(0,0,width,height);
 let image,bytes;
 for(let q=96;q>=4;q-=2){
 image=canvas.toDataURL('image/jpeg',q/100).split(',')[1];bytes=atob(image).length;
 if(bytes<=+$('kb').value*1024)break;
 }
 if(bytes>+$('kb').value*1024)throw Error('请提高文件上限或减小像素尺寸。');
 const data={width,height,image,bytes},size=$('preset').selectedOptions[0].text.match(/(\d+)×(\d+) mm/);
 if(size&&$('preset').value===[width,height].join(',')){
 try{
 const {jsPDF}=await import(cdn+'jspdf@3.0.4/+esm'),pdf=new jsPDF(),w=+size[1],h=+size[2],gap=w===35&&h===49?5:1,n=gap===5?4:Math.floor(211/(w+1));
 for(let i=0;i<n;i++)pdf.addImage('data:image/jpeg;base64,'+image,'JPEG',i*(w+gap),0,w,h);
 data.print_pdf=pdf.output('datauristring').split(',')[1];data.print_count=n;data.print_layout={width_mm:w,height_mm:h,columns:n,gap_mm:gap};
 }catch{data.pdfError=true}
 }
 return data;
}
