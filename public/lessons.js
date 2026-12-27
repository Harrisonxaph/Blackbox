export const lessons = [
  [
    "A prediction is a guess",
    "A satellite model guesses whether a rock is present. A human checks later. Encode yes as 1 and no as 0.",
    "prediction = 1\nactual = 0\nprint(prediction)",
    "A name holds a value. = assigns the right side to the name on the left. Here 1 is an int, a whole number.|Store the observed truth separately. Change this 0 to 1 and the guess matches.|Parentheses pass the named value into the print function, which displays 1. Without this call nothing is displayed.",
  ],
  [
    "Lists keep things in order",
    "Keep guesses in the same order as the checked images. Position numbers are called indexes.",
    "guesses = [1, 0, 0]\nfirst = guesses[0]\nprint(first)",
    "Square brackets create a list. Commas separate its three values. Swapping items changes which image they belong to.|Brackets after a name select one item. Python starts at zero. [1] selects the second value, 0. [3] would raise IndexError.|Print the selected value, 1. Printing guesses instead would show the whole list.",
  ],
  [
    "Visit each position",
    "Imagine numbering three photographs. Find how many there are before starting.",
    "images = [0, 1, 1]\nsize = len(images)\nfor i in range(size):\n    print(i)",
    "Store three labels. Adding one would extend the loop by one visit.|len is a function. Give it the list as its argument and it returns the number of items, 3. Without size the next line lacks its input.|for repeats a block. in takes each value from range(3), which starts at 0 and stops before 3. i names the current index. The colon starts the block.|Four leading spaces put print inside the loop. It prints 0, then 1, then 2. Removing those spaces leaves an empty loop and raises IndentationError.",
  ],
  [
    "Keep a running total",
    "Think of a clicker. Each click adds one to the number already stored.",
    "count = 0\ncount += 1\nprint(count)",
    "Start at zero. Without this assignment the next line cannot find count and raises NameError.|+= adds and stores the result, like count = count + 1. A plain = 1 would overwrite any earlier total.|Display 1. Repeat the middle line before printing and you get 2.",
  ],
  [
    "Decide when to act",
    "A gate opens only for a matching badge. Ask a yes or no question.",
    "badge = 2\nif badge == 2:\n    print(badge)",
    "Store a badge number. Try tracing this with 3 instead.|== compares two values and returns a Boolean, True or False. Unlike assignment, this leaves badge unchanged. if runs its indented block only for True. The colon marks its start.|Print 2 for an accepted badge. With badge set to 3 Python skips this line. Indent four more spaces for each nested decision.",
  ],
  [
    "Measure accuracy",
    "Imagine two hits in four shots. Divide hits by attempts to get the share that succeeded. ● ● ○ ○  means 2 ÷ 4 = 0.5 = 50%.",
    "hits = 2\nshots = 4\nshare = hits / shots\nprint(share * 100)",
    "Store the part we want to measure.|Store the whole. Reject zero attempts first because a share of nothing is undefined.|/ performs division. With ordinary integers Python returns a float, a number that can include a fraction, even for an exact division like 4 / 4 = 1.0.|* multiplies by 100 to express a share per hundred. This prints 50.0. Without multiplication you see 0.5. Engineers use accuracy to describe matching labels on a specific sample.",
  ],
  [
    "Check inputs first",
    "One prediction needs one checked label. Reject bad data before the loop. This example assumes two lists of binary integers.",
    "p = [1, 0]\na = [1]\nif len(p) != len(a):\n    print('Unequal lengths')",
    "Store two guesses.|Only one observation exists. A second would complete the pairings.|!= asks whether two sizes differ. Nested calls run first. Equal lengths skip this warning.|Quotes surround text, called a string. This prints a warning. A warning alone does not stop later code. Our lab blocks scoring for unequal lists, empty lists or labels outside 0 and 1.",
  ],
];
export const guide = [
  "Start the integer counter once. Move this inside the loop and earlier counts disappear.",
  "Read len(predictions) first. range gives each valid index to i in turn. The colon starts a repeated block. Without the loop you could not visit every pair.",
  "Increase the counter by one. Which rows reach this instruction?",
  "Returning to the left margin ends the loop. Divide the count by the list length once. Inside the loop this would compute intermediate shares.",
  "Display the float. Removing print hides the result but leaves accuracy stored.",
];
