"""Local brief routing and frame-accurate acting cues. Never execute prompt text."""
import json
import re

CHARACTER = r'персонаж|художник|мимик|человеч|стикм[еа]н|повар|геро[йяи]|character|stickman|cartoon|fighter|runner|actor|pancake|мульт|поединок|бойцы|драка|ниндзя|\bchef\b'


def choose(route, brief='', requested='auto'):
    if route not in ('acting', 'canvas', 'three'):
        return 'off'
    if requested != 'auto':
        return requested
    words = brief.lower().replace('ё', 'е')
    if route != 'acting' and not re.search(CHARACTER,words):
        return 'off'
    if re.search(r'без динамики|без движения|неподвижн\w* персонаж|still character|no motion', words):
        return 'off'
    # A quiet soundtrack or a slow camera alone is not an acting direction.
    words = re.sub(r'\b(?:спокойн\w*|медленн\w*|calm|slow)\s+(?:музык\w*|камер\w*|music|camera|soundtrack)', '', words)
    if re.search(r'созерцательн|медленн|спокойн|нетороплив|замедленн|без резких движений|\b(?:calm|slow|gentle|contemplative)\b', words):
        return 'calm'
    return 'chef-v3'


def select(prompt, has_media=False, previous=False):
    """A suggestion, never execute a prompt as a command. Explicit scope has priority."""
    s=' '.join(prompt.casefold().replace('ё','е').split())
    has=lambda pat: bool(re.search(pat,s))
    writing=has(r'(?:только|лишь|просто|нужен|напиши|дай) (?:мне )?(?:текст|разбор|совет|промпт|иде[юи]|сценарий|план)')
    production=has(r'\b(?:и|затем|потом|сразу)\s+(?:сразу\s+)?(?:анимируй|отрендер|смонтир|(?:сделай|создай|сними|собери)\s+(?:по нему\s+)?(?:мульт|ролик|фильм|анимаци|видео))')
    if (writing and not production) or has(r'(?:только|лишь) (?:мне )?(?:сценарий|текст|план|разбор)|не (?:рендер|создавай видео|делай видео)|без рендера|(?:script|advice|analysis|prompt|plan|story) only|do not render|no render'):
        return 'text'

    if has(r'(?:только|лишь|замен[аи]|поменяй) (?:звук|аудио|музык|дорожк)|картинк\w* не (?:трог|меня)|(?:audio|sound|music)[- ]only|replace (?:the )?(?:soundtrack|audio|music)'):
        return 'sound'
    if previous or has(r'continue (?:the |my )?(?:film|video|scene)|revise the ending|продолж\w* (?:ролик|монтаж|верси)|\b(?:v|в)\d+\b.*(?:прав|измени|замен|передела|остав)|исправь концовк|доработай (?:ролик|анимац)'):
        return 'continue'
    clean=re.sub(r'\b(?:без|не|without|no)\s+(?:3d|3д|blender|блендер\w*|three\.js|анимаци\w*|озвучк\w*|субтитр\w*|монтаж\w*)\b','',s)
    s=clean.strip()
    if has(r'panel|screen recording|панел[ьи]|интерфейс|скринкаст|screen demo|dashboard|interface|\bui\b|курсор|cursor'):
        return 'panel'
    if has(r'\bblender\b|блендер|\.blend\b|риггинг|риг персонажа|симуляци\w* ткани'):
        return 'blender'
    if has(r'поверх (?:кадра|видео|съемки)|встрой|дорису|накладыва|наложи (?:график|анимац)|overlay|composit') or (has_media and has(r'добавь (?:героя|персонажа|график|анимац)')):
        return 'hybrid'
    if has(r'субтитр|переозвуч|дубляж|локализ|subtitle|dub\b|озвучь') and not has(r'смонтир|анимаци|мульт|нарезк|склей|монтаж'):
        return 'voice'
    if has(r'склей|нареж|нарезк|смонтир|из (?:\d+ |моих |этих |готовых )*(?:клип|видео|футаж|ролик|запис)|архивн\w+ (?:съем|кадр)|монтаж из|montage|edit (?:my |these |the )?clips|stitch|join (?:the )?clips'):
        return 'montage'
    if has(r'three\.?js|(?<![.\d])3[dд]\b|webgl|облет|пролет|полет\w* (?:через|сквозь)|летит (?:через|сквозь)|камер\w* (?:летит|следует|за )|fly.?through|chase cam|orbit camera|flies through'):
        return 'three'
    if has(r'инфограф|визуализац|диаграмм|explainer|объясняющ|график (?:роста|цен)|data chart'):
        return 'explainer'
    if has(CHARACTER):
        return 'acting'
    if has(r'2[.,]5[dд]|2[dд]|иллюзи|анимац|фигур|шестер|canvas|loop|animation|vector|петл'):
        return 'canvas'
    if has_media:return 'montage'
    return 'review'



def direction(folder, path):
    """Compile global story beats. Each shot receives just its own events."""
    raw=(folder/"project.js").read_text("utf8")
    project=json.loads(raw.removeprefix("window.PROJECT = ").strip().removesuffix(";"))
    data=path if isinstance(path,dict) else json.loads(path.read_text("utf8"))
    if isinstance(data,dict) and "direction" in data:
        data=data["direction"]
    if not isinstance(data,dict) or not isinstance(data.get("beats"),list):
        raise ValueError("Provide a beats array")
    for key in ("fps","frames"):
        if data.get(key,project[key])!=project[key]:
            raise ValueError("Check "+key+" against project.js")
    events=[]
    last=-1
    for beat in data["beats"]:
        if not isinstance(beat,dict) or type(beat.get("frame"))!=int or not last<=beat["frame"]<project["frames"] or beat["frame"]<0:
            raise ValueError("Use ordered global frames inside the film")
        last=beat["frame"]
        if "motion" not in beat:
            continue
        m=beat["motion"]
        if (not isinstance(m,dict) or set(m)-{"id","strength","tempo","response"} or
            not isinstance(m.get("id"),str) or not m["id"].strip() or
            any(e["id"]==m["id"] for e in events) or not isinstance(m.get("response",""),str)
            or any(type(m.get(k,1)) not in (int,float) for k in ("strength","tempo"))
            or m.get("strength",1)<0 or m.get("tempo",1)<=0):
            raise ValueError("Invalid or duplicate motion at frame "+str(last))
        events.append(dict(m,frame=last))
    cfg=dict(fps=project["fps"],frames=project["frames"],events=events)
    body="window.DIRECTION = "+json.dumps(cfg,allow_nan=False)+";\n"
    dest=folder/"direction.js"
    if dest.is_symlink():
        raise ValueError("Expected local direction.js")
    dest.write_text(body,encoding="utf8")
    print("Compiled",len(events),"contacts into direction.js")
