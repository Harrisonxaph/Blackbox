# Python standard

Start from an observable action. Show 3–10 lines, read in order and name the data type. Cover every new token and explain what changes if a line moves, disappears or takes another value. Pair a correct example with a small variation before testing. Ask for a prediction, then inspect state after each instruction.

For M1 demonstrate integer labels, list order, zero-based selection, assignment versus equality, nested function calls, range endpoints, indentation, mutation of a counter and float division. Explain how missing syntax, unknown names and invalid indexes differ from a valid script that computes the wrong quantity. Save broader TypeError, KeyError and AttributeError investigations for the corresponding data structures and libraries.

Accept help at any stage. Show the complete repair only after explicit reveal. A fresh attempt starts without hints. Label restricted grammar diagnostics separately from Python exceptions.

M2 introduces Boolean variables, comparison order and the meaning of and and not. Demonstrate a strict boundary and an inclusive one with concrete integers. Explain why assignment stores the result after evaluating the comparison and why only the matching error counter increments. The rover editor accepts only a comparison, without the assignment prefix.

M3 introduces dictionary braces, key-value colons, commas, string versus integer keys, nested lookup, augmented assignment and missing-key behavior. Compare an indexed list with a keyed mapping. Explain why each row must be independent, why reading an absent key raises KeyError and why resetting a counter loses earlier observations.
