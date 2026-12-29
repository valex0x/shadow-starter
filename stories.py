"""Save an inspectable selection from three agent-authored pitches."""
import json

WEIGHTS = {"opening": 2, "clarity": 3, "payoff": 3, "feasibility": 2}


def initialize(folder):
    fields = dict(title="", opening="", turn="", ending="", hardest_action="",
                  reason="", scores=dict.fromkeys(WEIGHTS, 0))
    (folder / "ideas.json").write_text(json.dumps([fields]*3,indent=2)+"\n", encoding="utf8")
    with (folder / "brief.md").open("a",encoding="utf8") as f:
        f.write("\n## One-brief mode\n\nFollow auto.md unless the request sets a narrower scope.\n")


def choose_story(folder):
    ideas = json.loads((folder / "ideas.json").read_text(encoding="utf8"))
    if not isinstance(ideas,list) or len(ideas)!=3:
        raise ValueError("Provide exactly three pitches.")
    ranked = []
    for idea in ideas:
        if not isinstance(idea,dict) or not all(isinstance(idea.get(k),str) and idea[k].strip()
                for k in ("title","opening","turn","ending","hardest_action","reason")):
            raise ValueError("Each pitch needs an opening, turn, ending, hardest action, title and reason.")
        scores=idea.get("scores")
        if not isinstance(scores,dict) or set(scores)!=WEIGHTS.keys() or not all(
                type(n) is int and 1<=n<=5 for n in scores.values()):
            raise ValueError("Score each criterion from 1 to 5.")
        total=sum(scores[k]*w for k,w in WEIGHTS.items())
        ranked.append(dict(idea,total=total))
    for key in ("title","turn"):
        if len({" ".join(i[key].casefold().split()) for i in ideas})!=3:
            raise ValueError("Use distinct titles and turns.")
    ranked.sort(key=lambda i:(-i["total"],-i["scores"]["clarity"],-i["scores"]["payoff"],
                              -i["scores"]["feasibility"],i["title"].casefold()))
    if ranked[0]["total"]<30 or min(ranked[0]["scores"][k] for k in ("clarity","feasibility"))<3:
        raise ValueError("Revise the pitches. Aim for 30/50 and at least 3 in clarity and feasibility.")
    result=dict(selected=ranked[0]["title"],weights=WEIGHTS,ranked=ranked)
    target=folder/"selection.json"
    if target.exists() or target.is_symlink():
        raise FileExistsError("A selection already exists. Work in a fresh project.")
    if "direction" in ranked[0]:
        from director import direction
        if (folder/"direction.js").read_text("utf8").strip()!="window.DIRECTION = null;":
            raise ValueError("This project already has direction notes. Preserve them in a fresh copy.")
        direction(folder,ranked[0])
    with target.open("x",encoding="utf8") as f:
        json.dump(result,f,ensure_ascii=False,indent=2)
    print("Selected:",result["selected"],"—",ranked[0]["total"],"/ 50")
