"""Exam helper CLI for writing feedback and math practice tests.

This module exposes two entry points via the command line:

* ``python exam_helper.py writing`` – prompts for a writing sample and
  produces targeted suggestions to improve it.
* ``python exam_helper.py math`` – generates three math practice tests
  containing a mix of algebra, geometry, trigonometry, pi, spatial
  reasoning, and word problem questions.

The script is intentionally self-contained and avoids third-party
dependencies so that it can run in constrained environments.
"""

from __future__ import annotations

import argparse
import math
import random
import re
import statistics
import sys
import textwrap
from dataclasses import dataclass
from typing import Callable, List, Sequence


# ---------------------------------------------------------------------------
# Writing helper


def _split_sentences(text: str) -> List[str]:
    """Split *text* into sentences while discarding empty segments."""

    candidates = re.split(r"(?<=[.!?])\s+", text.strip())
    return [candidate.strip() for candidate in candidates if candidate.strip()]


def _tokenise_words(text: str) -> List[str]:
    word = ""
    words = []
    for char in text:
        if char.isalpha():
            word += char.lower()
        else:
            if word:
                words.append(word)
                word = ""
    if word:
        words.append(word)
    return words


def analyse_writing(text: str) -> str:
    """Return a formatted analysis of *text* with improvement suggestions."""

    sentences = _split_sentences(text)
    words = _tokenise_words(text)
    num_words = len(words)
    unique_words = len(set(words))

    average_sentence_length = (
        statistics.mean(len(_tokenise_words(sentence)) for sentence in sentences)
        if sentences
        else 0
    )

    syllables = sum(_estimate_syllables(word) for word in words)
    num_sentences = max(len(sentences), 1)
    num_syllables = max(syllables, 1)

    # Flesch Reading Ease score.
    reading_ease = 206.835 - 1.015 * (num_words / num_sentences) - 84.6 * (
        num_syllables / num_words
    ) if num_words else 0

    type_token_ratio = unique_words / num_words if num_words else 0

    suggestions: List[str] = []

    if average_sentence_length > 22:
        suggestions.append(
            "Many sentences are long. Split complicated thoughts into two or more sentences to improve clarity."
        )
    elif average_sentence_length < 12 and num_sentences > 2:
        suggestions.append(
            "Most sentences are short. Combine closely related ideas so the writing flows more naturally."
        )

    if type_token_ratio < 0.45:
        suggestions.append(
            "Diversify your vocabulary by replacing repeated words with precise, topic-specific alternatives."
        )
    elif type_token_ratio > 0.75 and num_words < 200:
        suggestions.append(
            "Your vocabulary is varied, but expanding on key points with concrete examples could strengthen the argument."
        )

    if reading_ease > 80:
        suggestions.append(
            "The tone is quite informal. Introduce academic connectors (e.g., 'therefore', 'consequently') to sound more scholarly."
        )
    elif reading_ease < 40:
        suggestions.append(
            "Sentence structure is demanding. Simplify complex clauses and ensure each paragraph has a clear topic sentence."
        )

    if num_sentences < 4:
        suggestions.append(
            "Add additional paragraphs that develop the introduction, body, and conclusion to create a full essay arc."
        )

    transitions = sum(
        1 for word in words if word in {"however", "therefore", "moreover", "consequently", "furthermore"}
    )
    if transitions < 2 and num_sentences >= 4:
        suggestions.append(
            "Incorporate transition words (e.g., 'however', 'moreover') to emphasise relationships between ideas."
        )

    if not suggestions:
        suggestions.append(
            "Great balance of sentence length, vocabulary, and structure. Proofread for mechanics and you are ready to submit!"
        )

    summary = textwrap.dedent(
        f"""
        Writing analysis
        ----------------
        Sentences analysed : {len(sentences)}
        Total words        : {num_words}
        Average sentence   : {average_sentence_length:.1f} words
        Type-token ratio   : {type_token_ratio:.2f}
        Reading ease score : {reading_ease:.1f} (Flesch)

        Suggestions for improvement
        ---------------------------
        """
    ).strip()

    bullet_points = "\n".join(f"- {suggestion}" for suggestion in suggestions)
    return f"{summary}\n{bullet_points}"


def _estimate_syllables(word: str) -> int:
    vowels = "aeiouy"
    syllables = 0
    prev_is_vowel = False
    for char in word:
        if char in vowels:
            if not prev_is_vowel:
                syllables += 1
            prev_is_vowel = True
        else:
            prev_is_vowel = False
    if word.endswith("e") and syllables > 1:
        syllables -= 1
    return max(syllables, 1)


# ---------------------------------------------------------------------------
# Math helper


@dataclass
class Question:
    number: int
    question_type: str
    prompt: str
    answer: str
    explanation: str


QuestionGenerator = Callable[[random.Random, int], Question]


def _algebra_question(rng: random.Random, number: int) -> Question:
    a = rng.randint(2, 9)
    b = rng.randint(1, 12)
    x = rng.randint(-10, 10)
    c = a * x + b
    prompt = f"Solve for x: {a}x + {b} = {c}"
    answer = str(x)
    explanation = textwrap.dedent(
        f"""
        Subtract {b} from both sides to obtain {a}x = {c - b}, then divide by {a}.
        """
    ).strip()
    return Question(number, "Algebra", prompt, answer, explanation)


def _geometry_question(rng: random.Random, number: int) -> Question:
    shape = rng.choice(["rectangle", "triangle", "circle"])
    if shape == "rectangle":
        length = rng.randint(4, 12)
        width = rng.randint(3, 10)
        area = length * width
        prompt = f"Find the area of a rectangle with length {length} cm and width {width} cm."
        answer = f"{area} square cm"
        explanation = f"Area of a rectangle is length × width = {length} × {width}."
    elif shape == "triangle":
        base = rng.randint(5, 14)
        height = rng.randint(4, 10)
        area = base * height / 2
        prompt = f"Find the area of a triangle with base {base} cm and height {height} cm."
        answer = f"{area:g} square cm"
        explanation = f"Area of a triangle is 1/2 × base × height = 0.5 × {base} × {height}."
    else:
        radius = rng.randint(3, 8)
        circumference = 2 * math.pi * radius
        prompt = f"What is the circumference of a circle with radius {radius} cm? Use π ≈ 3.14."
        answer = f"{(2 * 3.14 * radius):.2f} cm"
        explanation = f"Circumference = 2πr; substitute r = {radius}."
    return Question(number, "Geometry", prompt, answer, explanation)


def _trigonometry_question(rng: random.Random, number: int) -> Question:
    angle = rng.choice([30, 45, 60, 90])
    function = rng.choice(["sin", "cos", "tan"])
    values = {
        ("sin", 30): "1/2",
        ("sin", 45): "√2/2",
        ("sin", 60): "√3/2",
        ("sin", 90): "1",
        ("cos", 30): "√3/2",
        ("cos", 45): "√2/2",
        ("cos", 60): "1/2",
        ("cos", 90): "0",
        ("tan", 30): "√3/3",
        ("tan", 45): "1",
        ("tan", 60): "√3",
        ("tan", 90): "undefined",
    }
    prompt = f"Evaluate {function}({angle}°)."
    answer = values[(function, angle)]
    explanation = "Use special right triangle ratios (30-60-90 or 45-45-90) to determine the exact value."
    return Question(number, "Trigonometry", prompt, answer, explanation)


def _pi_question(rng: random.Random, number: int) -> Question:
    diameter = rng.randint(4, 16)
    prompt = f"A circle has diameter {diameter} cm. What is its area? Use π ≈ 3.14."
    radius = diameter / 2
    area = 3.14 * radius ** 2
    answer = f"{area:.2f} square cm"
    explanation = f"Area = πr² = 3.14 × ({radius})²."
    return Question(number, "Pi", prompt, answer, explanation)


def _spatial_reasoning_question(rng: random.Random, number: int) -> Question:
    sequences = [
        ("2, 6, 12, 20, ?", "30", "The differences are +4, +6, +8, so next is +10."),
        ("5, 10, 17, 26, ?", "37", "Add consecutive odd numbers: +5, +7, +9, +11."),
        ("1, 4, 9, 16, ?", "25", "Perfect squares increase by 2n+1 each step."),
        ("3, 9, 27, ?, 243", "81", "Multiply by 3 to move along the sequence."),
    ]
    sequence, answer, explanation = rng.choice(sequences)
    prompt = f"What number should replace the question mark in the sequence: {sequence}"
    return Question(number, "Spatial Reasoning", prompt, answer, explanation)


def _word_problem_question(rng: random.Random, number: int) -> Question:
    price = rng.randint(5, 20)
    quantity = rng.randint(3, 8)
    discount = rng.choice([0.1, 0.15, 0.2])
    total = price * quantity
    discounted_total = total * (1 - discount)
    prompt = (
        f"A shop sells notebooks for ${price} each. If you buy {quantity} notebooks and receive a {int(discount*100)}% discount, "
        "what is the total cost?"
    )
    answer = f"${discounted_total:.2f}"
    explanation = (
        f"Multiply price × quantity = ${total:.2f}. Apply the discount by multiplying by (1 - {discount})."
    )
    return Question(number, "Word Problem", prompt, answer, explanation)


QUESTION_GENERATORS: Sequence[tuple[str, QuestionGenerator]] = (
    ("Algebra", _algebra_question),
    ("Geometry", _geometry_question),
    ("Trigonometry", _trigonometry_question),
    ("Pi", _pi_question),
    ("Spatial Reasoning", _spatial_reasoning_question),
    ("Word Problem", _word_problem_question),
)


def generate_math_tests(rng: random.Random, num_tests: int = 3, questions_per_test: int = 20) -> str:
    output_lines: List[str] = []
    type_cycle = list(QUESTION_GENERATORS)
    for test_index in range(1, num_tests + 1):
        output_lines.append(f"Math Practice Test {test_index}")
        output_lines.append("=" * (18 + len(str(test_index))))
        output_lines.append("")
        distribution = _balanced_distribution(len(type_cycle), questions_per_test)
        plan: List[QuestionGenerator] = []
        for (_, generator), count in zip(type_cycle, distribution):
            plan.extend([generator] * count)
        rng.shuffle(plan)

        for question_number, generator in enumerate(plan, start=1):
            question = generator(rng, question_number)
            output_lines.append(
                textwrap.dedent(
                    f"""
                    {question_number}. [{question.question_type}] {question.prompt}
                       Answer: {question.answer}
                       Tip   : {question.explanation}
                    """
                ).strip()
            )
        output_lines.append("\n")
    return "\n".join(output_lines).strip()


def _balanced_distribution(num_types: int, total_questions: int) -> List[int]:
    base = total_questions // num_types
    remainder = total_questions % num_types
    distribution = [base] * num_types
    for i in range(remainder):
        distribution[i] += 1
    return distribution


# ---------------------------------------------------------------------------
# CLI


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Exam helper for writing feedback and math practice tests")
    subparsers = parser.add_subparsers(dest="command", required=True)

    writing_parser = subparsers.add_parser("writing", help="Analyse a writing sample")
    writing_parser.add_argument("text", nargs="?", help="Writing sample. If omitted, the program will prompt for input.")

    math_parser = subparsers.add_parser("math", help="Generate math practice tests")
    math_parser.add_argument("--seed", type=int, default=None, help="Seed for deterministic question sets")

    return parser


def main(argv: Sequence[str] | None = None) -> None:
    parser = build_parser()
    args = parser.parse_args(argv)

    if args.command == "writing":
        if args.text:
            text = args.text
        else:
            print("Enter your writing sample. Press Ctrl+D (Unix) or Ctrl+Z (Windows) to finish.\n")
            text = sys.stdin.read()
        print(analyse_writing(text))
    elif args.command == "math":
        rng = random.Random(args.seed)
        print(generate_math_tests(rng))
    else:
        parser.error("Unknown command")


if __name__ == "__main__":
    main()
