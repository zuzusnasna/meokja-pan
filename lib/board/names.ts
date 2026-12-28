/** AI가 부른 이름을 간판에 적을 이름으로 다듬고, 같은 집을 한 집으로 모은다. */

const BRACKETS = /\([^)]*\)|\[[^\]]*\]|（[^）]*）/g
const BRANCH = /^(?:.*(?:본점|직영점|지점|분점|호점)|[가-힣A-Za-z0-9]{1,12}점)$/
/** '…점'으로 끝나도 지점 이름이 아니라 상호의 일부인 말. */
const NOT_BRANCH = /(?:반점|주점|서점|제과점|양과점|정육점|만두전문점|전문점|백화점|요리점|음식점|상점|편의점|포장마차점)$/

/** 간판에 적을 짧은 이름. 지점 이름과 괄호를 떼고, 끝에 붙은 동네 이름도 뗀다. */
export function signName(name: string, places: string[] = []): string {
  const bare = name.replace(BRACKETS, ' ').trim()
  const hangulInside = name.match(/\(([가-힣][가-힣\s]*[가-힣])\)/)?.[1]
  if (hangulInside && !/[가-힣]/.test(bare) && !BRANCH.test(hangulInside)) return hangulInside

  const words = bare.split(/\s+/).filter(Boolean)
  while (words.length > 1) {
    const last = words[words.length - 1]!
    if ((BRANCH.test(last) && !NOT_BRANCH.test(last)) || places.includes(last)) words.pop()
    else break
  }
  return words.join(' ') || name.trim()
}

const SPELLINGS: [RegExp, string][] = [
  [/coffee/g, '커피'],
  [/caf[eé]/g, '카페'],
  [/bakery/g, '베이커리'],
  [/roasters?/g, '로스터스'],
  [/project/g, '프로젝트'],
]

/** 띄어쓰기, 지점, 대소문자, 영문 표기가 달라도 같은 집이면 같은 값이 나온다. */
export function shopKey(name: string, places: string[] = []): string {
  const key = signName(name, places)
    .replace(/[\s·.,'’&-]/g, '')
    .toLowerCase()
  return SPELLINGS.reduce((k, [from, to]) => k.replace(from, to), key)
}

/** 한 집이 아니라 여러 집이 모인 곳. */
const AREA =
  /(?:골목|시장|거리|상권|백화점|푸드코트|먹자타운|곱창타운|순대타운|장어타운|회센터|직판장|단지|상가|[가세]로수길|리단길|포차촌|카페촌|아울렛|쇼핑몰|스퀘어|터미널|휴게소|해수욕장|공원)$/
/** 가게가 아니라 가게를 소개하는 곳. */
const GUIDE = /^(?:식신|다이닝코드|캐치테이블|망고플레이트|블루리본|미쉐린|미슐랭|네이버|카카오|구글|백년가게|오래가게|트립어드바이저|테이블링)/
/** 어느 동네에나 있는 체인은 동네 판에 올리지 않는다. */
const CHAIN =
  /스타벅스|투썸|이디야|메가\s?(?:커피|MGC)|컴포즈|빽다방|할리스|파리바게|뚜레쥬르|맥도날드|버거킹|롯데리아|맘스터치|커피빈|폴\s?바셋|파스쿠찌|엔제리너스|탐앤탐스|아웃백|빕스|애슐리|교촌|BBQ|BHC|굽네|본죽|김밥천국|홍콩반점|새마을식당|한신포차|역전우동|공차|던킨|배스킨|설빙|서브웨이|써브웨이|도미노|피자헛|미스터피자|쿠우쿠우|명륜진사갈비|육쌈냉면|한솥|본도시락|이삭토스트|KFC|파이브가이즈|쉐이크쉑|노브랜드|프랭크버거|더벤티|블루보틀|아티제|테라로사|노티드|런던베이글|빽보이|샤브올데이|고기싸롱|자연별곡|계절밥상|토다이|매드포갈릭|차이나팩토리|온더보더|바르다\s?김선생|죠스떡볶이|신전떡볶이|엽기떡볶이|청년다방|미소야|채선당|등촌샤브칼국수|두찜|두끼|바푸리|하남돼지집|본까스|유가네|놀부|원할머니|감성커피|매머드|하삼동|더리터|드롭탑|카페베네|요거프레소|크리스피크림/i

export function isShop(name: string): boolean {
  const sign = signName(name)
  return sign.replace(/\s/g, '').length >= 2 && !AREA.test(sign) && !GUIDE.test(sign) && !CHAIN.test(name)
}
