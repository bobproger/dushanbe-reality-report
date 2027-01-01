from arms import *


def build():
    with at(group="Statue.Sleeves"):
        sleeves()
    with at(group="Statue.Hands"):
        hands()
    from sceptre import sceptre

    with at(group="Statue.Sceptre"):
        sceptre()
    from portrait import portrait

    with at(group="Statue.Portrait"):
        portrait()
