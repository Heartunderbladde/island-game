// DD0193 选品。按原像素网格取样，补齐轮廓，点号留透明。仅在初始化时栅格化。
const portArt = (()=>{
  function tile(colors, rows){
    const c=document.createElement('canvas');
    c.width=rows[0].length*2;
    c.height=rows.length*2;
    const g=c.getContext('2d');
    rows.forEach((row,y)=>{
      for(let x=0;x<row.length;x++){
        if(row[x]==='.')continue;
        g.fillStyle=colors[row.charCodeAt(x)-65];
        g.fillRect(x*2,y*2,2,2);
      }
    });
    return c;
  }
  function icon(name, colors, rows){
    const c=tile(colors,rows);
    return '<img class="portIcon '+name+'" alt="" draggable="false" src="'+c.toDataURL()+'">';
  }
  const steel=['#071626','#edf6ff','#91bccf','#486c86','#351f29','#b45736','#ffa653'];
  const greens=['#092938','#469763','#217161','#b6e479'];
  return {
    // 01
    wrench:icon('wrench',steel,[
      '.........AAA...',
      '........ABBA...',
      '.......ABCA....',
      '.......ABCA..AA',
      '.......ABCCAACA',
      '......AADCCCCCA',
      '.....ADCADCCCA.',
      '....ADBCCAAAA..',
      '...ADBCCDA.....',
      '..ADBCCDA......',
      '.ADBCCDA.......',
      'ADCCCDA........',
      'ADACDA.........',
      'ADDDA..........',
      '.AAA...........'
    ]),
    // 03
    leaf:icon('leaf',greens,[
      '....A....',
      '...ADA...',
      '..ADDBA..',
      '.ABDDBCA.',
      '.ADBDCBA.',
      'ABDDDBBCA',
      'ADBDDBCBA',
      'ADDBDCBBA',
      'ABDDDBBCA',
      'ADBDDBCBA',
      '.ADBDCBA.',
      '.ADDDBBA.',
      '..ADDBA..',
      '...ADA...',
      '....A....',
      '....A....'
    ]),
    // 07
    tools:icon('tools',steel,[
      '...AAA........AA.',
      '...ABBA......ABCA',
      '....ACBA....ABCDA',
      'AA..ACBA....ACDA.',
      'ABAACCBA...ADAA..',
      'ABCCCCDA..ACA....',
      '.ABCCDABAACA.....',
      '..AAAADCBAA......',
      '......ADCBA......',
      '....EEFADCBAAAA..',
      '...EFGGFADADBBBA.',
      '..EFGGGE.ADCCCCBA',
      '.EFGGGFE.ACCCAACA',
      'EFGGGFE..ACCA..AA',
      'EFEGFE...ABCA....',
      'EFFFE.....ABCA...',
      '.EEE.......AAA...'
    ]),
    // 08
    saw:icon('saw',steel,[
      '.............AA',
      '............ABA',
      '...........ACA.',
      '..........ABDA.',
      '.........ACDA..',
      '........ACBDA..',
      '.......ABBDA...',
      '......ACBBDA...',
      '.....ACBBBA....',
      '...EACBBBDA....',
      '..EFFABBDA.....',
      '.EFEEFABDA.....',
      'EGE..EGAA......',
      'EEE..EGE.......',
      '..EEEGE........',
      '...EGE.........',
      '...EE..........'
    ]),
    // 09
    sprig:icon('sprig',greens,[
      '......AAA......',
      '.....ABDCA.....',
      '.....ACBBA.....',
      '.....ADBCA.....',
      'AAA..ACCCA..AAA',
      'ACBA..ABA..ABCA',
      'ABCCA.ABA.ACCBA',
      '.ABBBA.B.ABBBA.',
      '..AAAACDCAAAA..',
      '......ADA......',
      '.AAAAADDDAAAAA.',
      'ABCBA.CDA.CBCBA',
      '.AAA.AACAA.AAA.',
      '....AA.A.AA....',
      '...ABA.A.ABA...',
      '..AAA..A..AAA..'
    ]),
    // 06
    crown:icon('crown',['#532e25','#efb54e','#bd6831','#fff2bb'],[
      '.......A.......',
      '.A....ABA....A.',
      'ABA...ABA...ABA',
      'ABBA.ABBBA.ABBA',
      'ABBBABDBBBABBBA',
      '.ABBBDDBBBBBBA.',
      '.ACBBBBBBBBBCA.',
      '..ACBDBBBBBCA..',
      '..ACCBBCBCCCA..',
      '..ACBDDBBBBCA..',
      '...AAAAAAAAA...'
    ]),
    // 10
    blue:tile(['#12304a','#54afe5','#b0ecff','#376fb3','#ffb565','#ffe5a0','#16483d','#71ca79'],[
      '..AAA.AA.AAA...',
      '.ABCCABBACCBA..',
      '.ACCBADDABCCA..',
      '.ACBBBAABBBCA..',
      '..AABAEEABAA...',
      '.ABDAEFFEADBA..',
      '.ABDAEFFEADBA..',
      '..AABAEEABAA...',
      '.ACBBBAABBBCA..',
      '.ACCBADDABCCA..',
      '.ABCCABBACCBA..',
      '..AAA.AA.AAA...',
      '......GG....GG.',
      '......HG...GHHG',
      '...G..HG..G.GG.',
      '..GHG.HG.G.....',
      '..GHG.HG.G.G...',
      '...G..HGG.GHG..',
      '.GG.G.HG...GG..',
      'GHHGG.HG.......',
      '.GG..GHG.......',
      '......HG.......',
      '......HG.......',
      '......HG.......'
    ]),
    // 11
    amber:tile(['#803e28','#ffc857','#e97f34','#542d26','#16483d','#8ac457','#ffe5a0'],[
      '......A.A......',
      '...A.ABABA.A...',
      '..ABACGBGCABA..',
      '.ABGBCBBBCBGBA.',
      '..ABBCCBCCBBA..',
      '.ACCCDCDCDCCCA.',
      'ABGBCCDDDCCBGBA',
      '.ABBBDDDDDBBBA.',
      'ABGBCCDDDCCBGBA',
      '.ACCCDCDCDCCCA.',
      '..ABBCCBCCBBA..',
      '.ABGBCGBGCBGBA.',
      '..ABACBBBCABA..',
      '...A.ABABA.A...',
      '......AEA......',
      '......EEE...EEE',
      '......EFE..EFFE',
      '......EFE.EFFFE',
      'EEE...EFE.EFFE.',
      'EFFE..EFEEEEE..',
      'EFFFE.EFE......',
      '.EFFE.EFE......',
      '..EEEEEFE......',
      '......EFE......',
      '......EFE......'
    ])
  };
})();
