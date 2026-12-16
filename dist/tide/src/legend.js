// 독도 탐험대 v3.03 전설의 우산몬(천연기념물 7종)
// · 등장 조건: 도감 사진 수가 늘어날수록 한 종씩 소식이 열린다(이미 찍었거나 동행 중인 종은 늘 보인다). 강치(100)는 옛 기록이라 따로 다룬다.
// · 폼 체인지: 동행 중인 전설의 우산몬과 교감해 하트가 4개 이상이 되면 ‘사람 모습’으로 바꿀 수 있다.
//   사람 모습 그림은 전설마다 따로 그려진 도트(dots.png의 ‘-2’ 칸)를 쓴다. 말을 걸면 자기 이야기를 들려준다.
//   대사의 사실은 data/species.json(생김새·사는 곳·독도·보호 등급)에서 가져왔고, 말투만 창작이다.
// v3.13 전설은 ‘전’(밤의 등대 이야기) 뒤에 열리고, 그다음은 도감 수에 맞춰 한 종씩
const LEGEND_LADDER=[[68,4],[72,8],[70,13],[71,18],[75,24],[76,30],[18,38]]
const isLegend=n=>LEGEND_LADDER.some(([m])=>m===n)
const legendNeed=n=>LEGEND_LADDER.find(([m])=>m===n)?.[1]||0
const FORM_LEVEL=4
record.forms??={};record.legendNews??=[]
function legendOpen(n){
 if(!isLegend(n))return true
 return !!(record.album[n]||record.friends?.[n]||record.buddy===n||story.truth&&count(record.album)>=legendNeed(n))
}
function nextLegend(){return LEGEND_LADDER.find(([n])=>!legendOpen(n))}
// 사진을 찍은 뒤 새로 열린 전설 소식(한 번만)
function legendNews(){
 const fresh=LEGEND_LADDER.filter(([n])=>legendOpen(n)&&!record.legendNews.includes(n)&&!record.album[n])
 if(!fresh.length)return ''
 for(const [n] of fresh)record.legendNews.push(n)
 remember()
 const [n]=fresh[0],where=locations(n).map(id=>FIELDS[id]?.title).filter(Boolean)[0]
 if(sound)score.jingle('legend')
 return '전설의 우산몬 소식!  '+facts(n).name+obj(facts(n).name)+' '+(where?where+' 근처에서':'어딘가에서')+' 봤대요.'
}
function legendHint(){
 if(!story.truth)return '전설의 우산몬은 독도의 밤, 등대 이야기 뒤에 모습을 드러내요.'
 const next=nextLegend();if(!next)return ''
 return '도감 사진 '+next[1]+'종을 모으면 새로운 전설의 우산몬 소식이 들려요. (지금 '+count(record.album)+'종)'
}
const formReady=n=>isLegend(n)&&closeness(pastCare(record,n))>=FORM_LEVEL
const humanForm=n=>!!(n&&record.forms[n]&&formReady(n))
function setForm(n,on){
 if(on&&!formReady(n))return
 if(on)record.forms[n]=true;else delete record.forms[n]
 remember()
 note(facts(n).name+(on?' · 사람 모습으로 바뀌었어요! 말을 걸어 보세요.':' · 우산몬 모습으로 돌아왔어요.'))
 if(sound)score.jingle(on?'stamp':'select')
}
// 교감 화면 단추: 하트가 모자라면 남은 하트 수를 알려 준다
function legendFormButton(row,n,refresh){
 if(!isLegend(n))return
 const b=record.care[n]?pastCare(record,n):{pet:0,talk:0,feed:0,last:0},have=closeness(b)
 if(have<FORM_LEVEL){const x=addAct(row,'모습 바꾸기 · 하트 '+have+' / '+FORM_LEVEL,()=>{});x.disabled=true;x.title='하트가 '+FORM_LEVEL+'개가 되면 사람 모습으로 바꿀 수 있어요.';return}
 addAct(row,record.forms[n]?'우산몬 모습으로':'사람 모습으로 바뀌기',()=>{setForm(n,!record.forms[n]);closePanel();refresh?.()},true)
}
const LEGEND_LINES={
 68:['안녕, 나야 소쩍새. 사람 모습으로 만나는 건 처음이지?','머리에 귀처럼 솟은 깃이 보여? 나는 작은 올빼미야. 밤이 되면 ‘소쩍 소쩍’ 하고 울어.','원래는 산과 숲에서 지내. 독도 생물종 목록에도 내 이름이 올라 있어.','나는 천연기념물이야. 함부로 잡거나 괴롭히면 안 되는 새라는 뜻이지.','밤에 내 노래가 들리면 멀리서 조용히 들어 줘. 그게 우리를 지켜 주는 방법이야.'],
 72:['반가워, 나는 황조롱이야. 하늘에서 너희를 계속 보고 있었어.','공중에 멈춘 듯 날개를 파닥이는 거, 그게 정지비행이야. 그렇게 땅 위의 먹이를 찾지.','들판과 절벽을 좋아해. 독도에서 볼 수 있는 맹금류로도 소개돼.','나도 천연기념물이야. 둥지 근처에서는 조용히, 멀리서 지켜봐 줘.'],
 70:['쉿, 파도 소리 들려? 나는 뿔쇠오리야.','번식기가 되면 내 머리에 검은 깃이 솟아. 작은 바다오리지만 멋지지?','바다와 바위섬이 내 집이야. 독도에서 번식이 확인된 새라서 이 섬이 무척 소중해.','천연기념물이면서 멸종위기 야생생물 Ⅱ급이야. 바위섬을 깨끗하게 지켜 주면 내년에도 돌아올게.'],
 71:['날 알아보겠어? 하늘에서 가장 빠른 사냥꾼, 매야.','높은 하늘에서 먹이를 향해 아주 빠르게 내리꽂으며 사냥해.','바닷가 절벽에 둥지를 틀어. 독도 생물종 목록에도 내 이름이 있지.','나는 멸종위기 야생생물 Ⅰ급이라 특별히 보호받아. 절벽 둥지에는 가까이 가지 말아 줘.'],
 75:['안녕, 나는 고니야. 하얀 옷이 잘 어울리지?','온몸이 하얀 큰 새야. 겨울을 나러 우리나라에 찾아와.','원래는 호수와 강 하구에서 지내. 독도 생물종 목록에도 이름이 실려 있어.','천연기념물이면서 멸종위기 야생생물 Ⅱ급이야. 겨울 물가가 깨끗해야 우리가 쉴 수 있어.'],
 76:['반가워, 흑두루미야. 먼 길을 날아왔어.','몸은 회흑색이고 목은 하얘. 겨울을 나러 우리나라에 와.','원래는 논과 습지에서 쉬어. 독도 생물종 목록에도 내 이름이 있어.','천연기념물이면서 멸종위기 야생생물 Ⅱ급이야. 쉬는 곳을 지켜 주면 해마다 다시 올게.'],
 18:['놀랐지? 나는 동도 절벽의 사철나무야.','겨울에도 내 잎은 푸르고 두꺼워. 가을이 되면 주황 열매가 열려.','바닷가 바위 비탈에 뿌리를 내리고, 동도 절벽에서 100년 넘게 바닷바람을 견뎠어.','그래서 2012년에 천연기념물 ‘독도 사철나무’로 지정됐지. 멀리서 바라봐 주는 게 가장 큰 응원이야.']
}
const portraits={}
function humanPortrait(n){
 if(portraits[n])return portraits[n]
 const cv=document.createElement('canvas');cv.width=cv.height=192
 if(images.wild)dot(cv.getContext('2d'),images.wild,n,96,184,170,false,true)
 return portraits[n]=cv
}
function humanTalk(n,i=0){
 const lines=LEGEND_LINES[n];if(!lines)return visitFriend()
 const more=i+1<lines.length,name=facts(n).name+' · 사람 모습'
 if(sound&&!i)score.sfx('talk')
 if(!i){record.care[n]=pastCare(record,n);record.care[n].talk++;remember()}
 card({name,meta:state.f.title+'   ·   '+(i+1)+' / '+lines.length,portrait:humanPortrait(n),text:lines[i],action:more?'다음':'고마워'},more?()=>humanTalk(n,i+1):()=>{closePanel();note(facts(n).name+' · 이야기를 들려줬어요.')})
 const row=add('div','','actions extra')
 addAct(row,'우산몬 모습으로',()=>{setForm(n,false);closePanel()})
}
// 동행 친구에게 말 걸기(R · 누르기 · 스페이스): 사람 모습이면 대화, 아니면 1인칭 교감
function meetBuddy(){const n=record.buddy;if(!n)return;if(humanForm(n))humanTalk(n);else visitFriend()}
