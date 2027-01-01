from robe import *
from cloak import cloak
import body


def build():
    with at([0, 201.83, 129], s=0.251, group="Statue.Robe"):
        cloth()
        with at(group="Statue.Cloak"):
            cloak()
        body.build()
