Based largely on the protein study.

This document is a brain dump of my factory proposal.

# Problem statement
Nonlinear, uncertain system form: $x_{t+1} = f(x_t, u_t, s_t)$ where:
- System state: $ x \in \mathbb{X} \subseteq \mathbb{R}^{n_x}$
- Control inputs: $u \in \mathbb{U} \subseteq \mathbb{R}^{n_u}$
- discrete time index: $t = [1, ..., T]$
- "Set of realisations of process stochasticity" = randomness: $s \in \mathbb{S} \subseteq \mathbb{R}^{n_s}$
- $f: \mathbb{X} \times \mathbb{U} \times \mathbb{S} \rightarrow \mathbb{X}$
- $x_{t+1} \sim p(x_{t+1} | x_t, u_t)$

Notes: 
- This is the same as the protein paper and similar to another one in the annotated bibliography
- The notation is almost exactly the same as ones for DFA’s/NFA’s in automata theory, but that isn’t really necessary for the paper. Might be helpful in treating it like an automata for math things, though.
- This is extremely similar to what I have done so far


