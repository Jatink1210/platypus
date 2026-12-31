# Deep learning

Q: What is deep learning?
A: Deep learning uses neural networks with many layers to learn features directly from raw data. Early layers learn simple patterns and later layers combine them into complex ones. It works very well on images, speech and text when there is enough data and computing power.

Q: What is a neural network? | artificial neural network | ANN
A: A neural network is made of layers of connected units. Each unit takes a weighted sum of its inputs, adds a bias and applies a non-linear activation. Training adjusts the weights to reduce the error between the prediction and the true answer.

Q: What is a perceptron? | why can't a perceptron solve XOR
A: A perceptron is the simplest neural unit: a weighted sum followed by a threshold. It can only separate classes with a straight line, so it cannot solve XOR. Adding a hidden layer with a non-linear activation solves that.

Q: What is an activation function? | why do we need activation functions | why non linearity | activation function in neural network
A: An activation function adds non-linearity to a network. Without it, any number of layers would collapse into one linear transformation. Common choices are ReLU for hidden layers, sigmoid for binary output and softmax for multi-class output.

Q: What is ReLU? | why is ReLU used | dying ReLU | leaky ReLU
A: ReLU returns the input if it is positive and zero otherwise. It is cheap and reduces vanishing gradients because its slope is one for positive inputs. Units can die if they always output zero, and leaky ReLU fixes this with a small negative slope.

Q: What is the difference between sigmoid and softmax? | what is softmax | sigmoid function
A: Sigmoid squashes one number to between zero and one, so it suits binary or multi-label problems. Softmax turns a whole vector of scores into probabilities that add up to one, so it suits choosing one class out of many.

Q: What is backpropagation? | explain back propagation
A: Backpropagation calculates how much each weight contributed to the error. It applies the chain rule from the output layer back to the input, reusing the intermediate results. The optimiser then uses these gradients to update the weights.

Q: What is the vanishing gradient problem? | exploding gradient
A: In deep networks gradients are multiplied layer by layer, so they can shrink towards zero and the early layers stop learning. If they grow instead, training becomes unstable. Solutions are ReLU, good initialisation, batch normalisation, residual connections, and gradient clipping for exploding gradients.

Q: What is a CNN? | convolutional neural network | how does CNN work
A: A convolutional network slides small filters over an image to detect local patterns like edges, then combines them into shapes and objects. Because the same filter is shared everywhere, it needs far fewer parameters than a fully connected network. Pooling reduces the size along the way.

Q: What is pooling? | max pooling | average pooling
A: Pooling shrinks a feature map by summarising small regions. Max pooling keeps the strongest response and average pooling keeps the mean. It reduces computation and makes the network less sensitive to small shifts.

Q: What are padding and stride? | output size of convolution | convolution output formula
A: Padding adds a border around the input, and stride is how far the filter moves each step. The output size is n plus 2p minus f, divided by s, rounded down, plus one, where n is the input size, p the padding, f the filter size and s the stride.

Q: What is an RNN? | recurrent neural network
A: A recurrent network processes a sequence one step at a time and carries a hidden state forward as memory. It suits text and time series, but it struggles with long sequences because of vanishing gradients, and it cannot be fully parallelised.

Q: What is an LSTM? | long short term memory | GRU | LSTM vs GRU
A: An LSTM is a recurrent network with a cell state and three gates, forget, input and output, that control what to remember. This lets it learn longer dependencies than a plain RNN. A GRU is a simpler version with two gates and fewer parameters.

Q: What is a transformer? | transformer architecture | why transformers are better than RNN
A: A transformer processes the whole sequence at once using self-attention instead of recurrence. Every token can look directly at every other token, so it captures long-range relationships and trains in parallel. It is the base of models such as BERT and GPT.

Q: What is attention? | self attention | attention mechanism | query key value
A: Attention lets each token decide how much to focus on the others. Each token gets a query, a key and a value. We take the dot product of queries and keys, divide by the square root of the key size, apply softmax, and use the result to take a weighted sum of the values.

Q: Why do we divide by root d k in attention? | scaled dot product attention
A: With large key dimensions the dot products become large and push softmax into regions with tiny gradients. Dividing by the square root of the key dimension keeps their variance near one, so training stays stable.

Q: What is multi head attention?
A: Multi-head attention runs several attention operations in parallel, each with its own learned projections. Different heads can focus on different relationships, such as grammar or meaning. Their outputs are joined and projected again.

Q: What is positional encoding? | why positional encoding
A: Self-attention by itself ignores word order, so positional encoding adds information about each token's position. The original transformer used sine and cosine patterns. Many recent models use rotary embeddings.

Q: What is the difference between BERT and GPT? | encoder and decoder models
A: BERT uses the encoder and reads text in both directions, trained by filling in masked words, so it is good for understanding tasks. GPT uses the decoder and reads left to right, trained to predict the next token, so it is good for generating text.

Q: What is an embedding? | word embedding | word2vec
A: An embedding represents a word or item as a dense vector, so that similar things are close together. Word2Vec learns it by predicting nearby words. Transformer embeddings are contextual, so the same word gets a different vector in different sentences.

Q: What is dropout?
A: Dropout randomly switches off some units during training, so the network cannot depend on any single one. This reduces overfitting and acts like averaging many smaller networks. At test time all units are used.

Q: What is batch normalization? | batch norm vs layer norm
A: Batch normalisation standardises a layer's inputs using the mean and variance of the mini-batch, then applies a learned scale and shift. It makes training faster and more stable. Layer normalisation does it per example instead, so it suits transformers and small batches.

Q: What is an autoencoder? | variational autoencoder | VAE
A: An autoencoder compresses the input to a small code and then reconstructs it, so it learns useful features without labels. A variational autoencoder learns a probability distribution for the code, so we can sample from it to generate new data.

Q: What is a GAN? | generative adversarial network
A: A GAN has two networks competing: a generator makes fake samples and a discriminator tries to spot them. They improve together until the fakes look real. Training can be unstable and may suffer mode collapse, where the generator produces little variety.

Q: What is a diffusion model?
A: A diffusion model learns to reverse a process that gradually adds noise to data. To generate, it starts from random noise and removes it step by step. It gives high quality and variety, and is used for images, proteins and molecules, though sampling is slower.

Q: What is transfer learning? | pre-trained model
A: Transfer learning reuses a model trained on a large task for a related smaller one. We usually keep the early layers and fine-tune the later ones. It saves time and works well when we have little data.

Q: What is a residual connection? | ResNet | skip connection
A: A residual connection adds a layer's input directly to its output, so the layer only learns the difference. It gives gradients a direct path back, which allows very deep networks such as ResNet with over a hundred layers.

Q: What is a graph neural network? | GNN
A: A graph neural network learns from data made of nodes and edges. Each node updates its representation by combining messages from its neighbours, over several rounds. It suits molecules, social networks and knowledge graphs.

Q: What is the difference between epoch, batch and iteration? | what is an epoch | batch size
A: An epoch is one full pass over the training data. A batch is the group of samples processed together, and an iteration is one weight update. With 1000 samples and a batch size of 100, one epoch has 10 iterations.

Q: What is the Adam optimizer? | Adam vs SGD | optimizers in deep learning | momentum
A: Adam combines momentum, which averages past gradients, with a separate adaptive learning rate for each parameter. It converges quickly with little tuning. Plain SGD with momentum is slower to tune but sometimes generalises better.

Q: What is the learning rate? | what happens if learning rate is too high
A: The learning rate sets the size of each weight update. If it is too high, training overshoots or diverges. If it is too low, it is slow and can get stuck. We often start higher and reduce it with a schedule.

Q: What is weight initialization? | Xavier and He initialization | why not initialise weights to zero
A: If all weights start at zero, every unit in a layer learns the same thing. So we use small random values with controlled variance: Xavier suits tanh and sigmoid, and He suits ReLU. This keeps signals from vanishing or exploding.
