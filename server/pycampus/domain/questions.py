"""The warm-up questions. When the professor walks in, one is picked at
random and put on the board, so every class session starts with a problem.

Add a question by adding a string to QUESTIONS. Code goes on its own lines
with 4-space indents, because the board shows the text as written.
"""

import random as _random

QUESTIONS: tuple[str, ...] = (
    """Generate a list of even numbers starting from 1 up to 10.

def gen_even():
    pass""",

    """Generate a list of numbers from -10 to 10, where the numbers are divisible by 3.

def gen_div_three():
    pass""",

    """How will you construct L2 from L1?

L1 = [3, -1, 4, -5, 9]
L2 = [6, 8, 18]""",

    """How will you construct L2 from L1?

L1 = [3, -1, 4, -5, [9]]
L2 = [[3], [-1], [4], [-5]]""",

    """What is the output of this expression?

labels = ["even" if n % 2 == 0 else "odd" for n in range(5)]
print(labels)""",
)


def random_question(rng: _random.Random | None = None) -> str:
    return (rng or _random).choice(QUESTIONS)
