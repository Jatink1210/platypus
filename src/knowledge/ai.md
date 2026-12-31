# Artificial intelligence. One card per question: other wordings are separated by |

Q: What is artificial intelligence? | define AI | what do you mean by AI
A: Artificial intelligence is the field of building systems that do tasks which normally need human intelligence, such as understanding language, recognising images, reasoning and making decisions. Machine learning is its most successful branch today, because the system learns from data instead of fixed rules.

Q: What are the types of AI? | narrow AI general AI super AI | different types of artificial intelligence
A: By capability there are three types. Narrow AI does specific tasks and is all we have today. General AI would match a human across any task, and super AI would go beyond humans in every area. The last two are still theoretical.

Q: What is super AI? | what is artificial superintelligence | explain superintelligence | ASI | I want to know about super AI
A: Super AI, or artificial superintelligence, is a hypothetical AI that would outperform the best humans in every area, including reasoning, creativity and social skills. It does not exist today. Its main concern is control: making sure such a system stays aligned with human values.

Q: What is narrow AI? | weak AI | artificial narrow intelligence
A: Narrow AI is designed for one task or a limited set of tasks, such as face recognition, recommendations or chess. It can beat humans at that task but cannot transfer the skill elsewhere. All AI in use today is generally considered narrow AI.

Q: What is general AI? | AGI | artificial general intelligence | strong AI
A: Artificial general intelligence would understand, learn and apply knowledge across any intellectual task at a human level, including unfamiliar ones. It has not been achieved. Large language models are broad, but they still struggle with reliable reasoning, long-term planning and learning continuously.

Q: What is the Turing test? | explain Turing test | imitation game
A: The Turing test was proposed by Alan Turing in 1950. A human judge chats by text with a human and a machine, and if the judge cannot reliably tell which is the machine, the machine passes. It tests human-like conversation, not real understanding, which is its main criticism.

Q: What is the Chinese room argument?
A: It is John Searle's argument against strong AI. A person following a rule book could answer in Chinese without understanding a word of it. In the same way, a program can manipulate symbols correctly without any real understanding.

Q: What is the difference between AI, machine learning and deep learning? | AI vs ML vs DL | difference between AI and ML | difference between machine learning and deep learning
A: AI is the broad goal of intelligent machines. Machine learning is a part of AI where the system learns patterns from data. Deep learning is a part of machine learning that uses many-layered neural networks and learns the features by itself, but it needs more data and computing power.

Q: What is an intelligent agent? | agent in AI | rational agent
A: An intelligent agent perceives its environment through sensors and acts on it through actuators to reach a goal. A rational agent picks the action expected to maximise its performance measure, given what it has perceived so far.

Q: What are the types of agents? | types of AI agents
A: The main types are simple reflex, model-based reflex, goal-based, utility-based and learning agents. They go from reacting to the current input, to keeping an internal state, to planning for goals, to maximising a utility, and finally to improving from experience.

Q: What is PEAS? | PEAS description
A: PEAS stands for performance measure, environment, actuators and sensors. It is how we specify an agent's task. For a self-driving car, performance is safety and speed, the environment is the road, actuators are steering and brakes, and sensors are cameras and GPS.

Q: What is the difference between BFS and DFS? | breadth first search and depth first search
A: BFS explores level by level using a queue, and finds the shortest path when every step costs the same, but it uses a lot of memory. DFS goes deep first using a stack, needs far less memory, but may not find the shortest path.

Q: What is the A star algorithm? | A* search | explain A star
A: A star is an informed search that expands the node with the lowest f of n equals g of n plus h of n, where g is the cost so far and h is the estimated cost to the goal. In tree search it is optimal when the heuristic is admissible, meaning it never overestimates.

Q: What is a heuristic? | heuristic function | admissible heuristic
A: A heuristic is an estimate of the cost from a state to the goal, used to guide search. It is admissible if it never overestimates the true cost, and consistent if the estimate also obeys the triangle inequality between neighbouring states.

Q: What is the minimax algorithm? | alpha beta pruning | minimax and alpha beta
A: Minimax chooses moves in two-player games by assuming the opponent plays perfectly: one side maximises the score and the other minimises it. Alpha-beta pruning skips branches that cannot change the result, so it gives the same answer with far fewer nodes.

Q: What is hill climbing? | local search problems
A: Hill climbing is a local search that keeps moving to a better neighbouring state until none is better. It is simple and uses little memory, but can get stuck in local maxima, plateaus and ridges. Random restarts or simulated annealing help.

Q: What is knowledge representation?
A: It is how an AI system stores facts about the world so it can reason with them. Common forms are logic, rules, frames, semantic networks, ontologies and knowledge graphs.

Q: What is an expert system?
A: An expert system copies the decisions of a human expert in a narrow field. It has a knowledge base of facts and if-then rules, and an inference engine that applies them. MYCIN, for diagnosing infections, is a classic example.

Q: What is forward chaining and backward chaining? | difference between forward and backward chaining
A: Forward chaining starts from known facts and applies rules until it reaches a conclusion, so it is data-driven. Backward chaining starts from a goal and works back to find supporting facts, so it is goal-driven. Prolog uses backward chaining.

Q: What is a knowledge graph?
A: A knowledge graph stores entities as nodes and their relationships as labelled edges, such as "aspirin inhibits COX-1". It lets us combine data from many sources, query relationships and reason over multiple steps.

Q: What is an ontology?
A: An ontology is a formal description of the concepts in a field and how they relate. It gives everyone the same vocabulary. The Gene Ontology is a well-known example. A knowledge graph often uses an ontology as its schema.

Q: What is natural language processing? | NLP
A: Natural language processing lets computers understand and produce human language. Typical tasks are translation, sentiment analysis, named entity recognition, question answering and summarisation. Today most of it is done with transformer models.

Q: What is computer vision?
A: Computer vision lets machines extract meaning from images and video. Its main tasks are classification, object detection, segmentation and tracking. It is mostly done with convolutional networks and vision transformers.

Q: What is generative AI? | difference between generative AI and traditional AI
A: Generative AI creates new content such as text, images, code or molecules by learning the patterns of its training data. Traditional predictive AI labels or scores existing data. The main families are language models, diffusion models, GANs and variational autoencoders.

Q: What is a large language model? | LLM | how do LLMs work
A: A large language model is a transformer with billions of parameters, trained on huge amounts of text to predict the next token. After instruction tuning and human feedback it can follow requests. It generates text one token at a time from learned probabilities.

Q: What is a token? | tokenization
A: A token is the unit of text a model reads, usually a word piece. Tokenisation splits text into these units and maps them to numbers. Subword methods like byte pair encoding handle rare words by breaking them into known pieces.

Q: What is hallucination in LLMs? | how do you reduce hallucination
A: Hallucination is when a model gives a fluent but false or unsupported answer. It happens because the model predicts likely text, not verified facts. We reduce it with retrieval from trusted sources, citations, verification steps and lower temperature.

Q: What is RAG? | retrieval augmented generation
A: Retrieval augmented generation first finds relevant documents, usually by comparing embeddings, and then gives them to the language model as context. This keeps answers current and grounded in sources, without retraining the model.

Q: What is prompt engineering? | few shot prompting | chain of thought
A: Prompt engineering is designing the input so the model gives better output. Zero-shot gives only the instruction, few-shot adds examples, and chain-of-thought asks for reasoning in steps, which helps with complex problems.

Q: What is the difference between fine tuning and RAG? | fine-tuning vs RAG
A: Fine-tuning changes the model's weights, so it is best for teaching a style, format or skill. RAG leaves the weights alone and supplies knowledge at answer time, so it is best for facts that change or need citations. They can be combined.

Q: What is LoRA? | parameter efficient fine tuning | PEFT
A: LoRA freezes the original weights and trains small low-rank matrices added to them. This cuts the trainable parameters to a tiny fraction, so large models can be fine-tuned with little memory. It works because useful weight updates tend to have low rank.

Q: What is RLHF? | reinforcement learning from human feedback
A: In RLHF, people rank model answers, a reward model learns those preferences, and the language model is then optimised to score well on it, often with PPO. It makes the model more helpful and safer.

Q: What is a mixture of experts? | MoE
A: A mixture of experts has several expert sub-networks and a gating network that sends each input to only a few of them. The model can therefore have many parameters while using only a small part for each token, which saves computation.

Q: What is a multi agent system? | multi-agent AI
A: A multi-agent system has several agents that cooperate, compete or debate to solve a problem. With language models, each agent takes a role, such as researcher or critic. This helps with complex tasks and checking errors, but adds cost and coordination problems.

Q: What is explainable AI? | XAI | SHAP and LIME | model interpretability
A: Explainable AI makes a model's decisions understandable to people. SHAP gives each feature a fair share of the prediction using Shapley values, and LIME fits a simple model around one prediction. It matters most in medicine, finance and law.

Q: What is bias in AI? | AI ethics | ethical issues in AI
A: AI bias means systematically unfair results for some groups, usually from unrepresentative data or badly chosen labels. Other ethical issues are privacy, transparency, accountability and job impact. We address them with diverse data, fairness checks, audits and human oversight.

Q: What is fuzzy logic?
A: Fuzzy logic allows degrees of truth between zero and one instead of only true or false. For example, a room can be 0.7 warm. It is used in control systems such as washing machines and air conditioners.

Q: What is a genetic algorithm? | evolutionary algorithm
A: A genetic algorithm searches for good solutions by imitating evolution. It keeps a population of candidates, scores their fitness, and creates new ones by selection, crossover and mutation. It is useful when gradients are not available.

Q: What is a constraint satisfaction problem? | CSP
A: A constraint satisfaction problem has variables, a domain of values for each, and constraints between them. The aim is an assignment that breaks no constraint, as in map colouring or Sudoku. It is solved by backtracking with constraint propagation.

Q: What is a Bayesian network?
A: A Bayesian network is a directed acyclic graph where nodes are random variables and edges show direct dependence. Each node has a conditional probability table. The full joint probability is the product of each node given its parents.

Q: What are the applications of AI? | uses of artificial intelligence | AI in healthcare
A: AI is used in healthcare for diagnosis and drug discovery, in finance for fraud detection, in transport for route planning, and in education, agriculture and customer service. In healthcare its biggest value is finding patterns in images, genomes and records that people may miss.

Q: Will AI replace humans? | will AI take jobs | future of AI
A: I think AI will replace some tasks more than whole professions. Routine work will be automated, while judgement, empathy and responsibility stay with people. The best results come from people working with AI, so learning to use it well is important.

Q: How does ChatGPT generate its answers? | how does ChatGPT work | how does GPT generate text
A: ChatGPT is a large language model based on the transformer. It breaks the text into tokens and predicts the next token again and again until the answer is complete. It was first trained on a large amount of text, then tuned with instructions and human feedback. It does not look up facts unless it is connected to a search tool.
