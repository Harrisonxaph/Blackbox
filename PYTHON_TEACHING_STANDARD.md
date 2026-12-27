# Python standard

Start from an observable action. Show 3–10 lines, read in order and name the data type. Cover every new token and explain what changes if a line moves, disappears or takes another value. Pair a correct example with a small variation before testing. Ask for a prediction, then inspect state after each instruction.

For M1 demonstrate integer labels, list order, zero-based selection, assignment versus equality, nested function calls, range endpoints, indentation, mutation of a counter and float division. Explain how missing syntax, unknown names and invalid indexes differ from a valid script that computes the wrong quantity. Save broader TypeError, KeyError and AttributeError investigations for the corresponding data structures and libraries.

Accept help at any stage. Show the complete repair only after explicit reveal. A fresh attempt starts without hints. Label restricted grammar diagnostics separately from Python exceptions.

M2 introduces Boolean variables, comparison order and the meaning of and and not. Demonstrate a strict boundary and an inclusive one with concrete integers. Explain why assignment stores the result after evaluating the comparison and why only the matching error counter increments. The rover editor accepts only a comparison, without the assignment prefix.

M3 introduces dictionary braces, key-value colons, commas, string versus integer keys, nested lookup, augmented assignment and missing-key behavior. Compare an indexed list with a keyed mapping. Explain why each row must be independent, why reading an absent key raises KeyError and why resetting a counter loses earlier observations.

M4 distinguishes defining a function from calling it. Identify each parameter, the argument bound to it and where local names stop being available. Explain why the caller waits, why print cannot replace return and how an early return of None avoids division by zero. Predict calls with both an empty group and a real zero fraction. Keep the first edit focused on one assignment inside the function.

For M5 introduce abs with distances on either side of a query. Trace best as an index, not a score. Explain both arguments of range, len, list assignment, indexing, the conditional block and how strict greater-than preserves the earlier winner on a tie. Identify the first inappropriate data access separately from the step at which the winning index changes.

M6 introduces import aliases, DataFrame construction, Series selection, Boolean masks, method calls and keyword arguments. Explain duplicated with keep=False and distinguish a duplicate row from a shared ID. Read the inner brackets before the outer filter. Show isin and invert its Boolean result with ~. Contrast a single number comparison with one comparison per row. Explain why the target is appropriate for scoring but unavailable as a prediction input.

M7 introduces import aliases for NumPy, nested brackets, shapes, tuple notation, two-dimensional indexes, attributes, methods, axis arguments and elementwise arithmetic. Contrast the TypeError raised by dividing text with the AttributeError raised by calling a missing list method. Explain how each column receives its own minimum and range, and how ** 2 squares every error. Keep fitted weights visible during replay.

M8 introduces a list of integer indexes, the all-rows colon, class construction, named settings and method calls. Explain why fit needs training labels, why predict receives only inputs and how selection must agree across both calls. Show the difference between selecting a column and modifying its values.

M9 introduces floats as probabilities, integer indicators, subtraction and exponentiation. Compare signed and squared contributions before averaging. Show the difference between multiplying by two and raising to the second power. Explain int, min, zero-based bin selection and the None fallback for missing rates.

M10 teaches a conditional expression by reading the guard first. An integer count of zero selects None, keeping unavailable accuracy distinct from a measured zero. Show how a guard on the wrong count can still allow division by zero. Trace the printed fraction before converting to percent.

M11 separates multiplication from exponentiation and printed output from the stored weight. Explain signed subtraction, assignment order, tensor construction, named arguments, gradient attributes and method calls. Show why clearing gradients precedes repeated differentiation and how the optimiser changes parameters.

M12 covers list means, signed numbers, parentheses and abs. Contrast the assignment of a signed total with the use of absolute values for aggregate magnitude. Explain the import, masker, explainer call and the meaning of values and base_values before asking learners to interpret the recording.

M13 distinguishes assignment from equality and explains def, indented return, Boolean comparisons, assert and AssertionError. Introduce pytest decorators, fixture lookup by parameter name and test discovery. Show how a call pauses an assignment before the return supplies its value. Trace the fixed contract separately from the learner’s editable test.

M14 asks learners to construct two assignments and interpret their execution independently. Offer separate examples for division, units, inclusive comparisons, signed numbers, abs, accumulation, conditional expressions and missing results. Keep trace commentary factual. Record predicted observations before exposing experiment results.

M15 expands a repeated record check into comparison, Boolean operation and conditional increment. Show both Boolean inputs and the running count before and after each update. Explain why equality can accept two False values and how that differs from requiring two True values. Keep optional help separate from the independent trace.
