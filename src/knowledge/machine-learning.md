# Machine learning, statistics and evaluation

Q: What is machine learning? | define machine learning
A: Machine learning is the study of programs that improve at a task by learning from data instead of being explicitly programmed. We give it examples, it finds patterns, and it uses them to predict on new data.

Q: What are the types of machine learning? | supervised unsupervised reinforcement
A: The main types are supervised learning with labelled data, unsupervised learning that finds structure without labels, and reinforcement learning that learns from rewards. Semi-supervised and self-supervised learning sit in between.

Q: What is supervised learning?
A: Supervised learning trains on inputs with known correct outputs, and learns to map one to the other. If the output is a category it is classification, and if it is a number it is regression. Spam detection and price prediction are examples.

Q: What is unsupervised learning?
A: Unsupervised learning finds patterns in data without labels. The main tasks are clustering, dimensionality reduction and anomaly detection. Customer segmentation with k-means is a common example.

Q: What is the difference between supervised and unsupervised learning?
A: Supervised learning uses labelled data to predict a known target, so we can measure accuracy directly. Unsupervised learning has no labels and looks for hidden structure such as clusters, so it is harder to evaluate.

Q: What is reinforcement learning? | explain RL
A: In reinforcement learning an agent acts in an environment, receives rewards, and learns a policy that maximises the total reward over time. It must balance exploring new actions with using what already works. Games and robotics are typical examples.

Q: What is a Markov decision process? | MDP | Markov property
A: A Markov decision process describes a decision problem with states, actions, transition probabilities, rewards and a discount factor. The Markov property says the next state depends only on the current state and action, not on the earlier history.

Q: What is Q learning? | Bellman equation
A: Q-learning learns the value of taking each action in each state. It updates the estimate towards the reward plus the discounted best value of the next state, which comes from the Bellman equation. It is off-policy and needs no model of the environment.

Q: What is exploration versus exploitation? | epsilon greedy | upper confidence bound
A: Exploitation uses the best known option and exploration tries others to learn more. Epsilon-greedy explores at random a small part of the time. Upper confidence bound prefers options with a high estimate or high uncertainty.

Q: What is self supervised learning? | semi supervised learning
A: Self-supervised learning creates its own labels from the data, for example by hiding a word and predicting it. Semi-supervised learning combines a small labelled set with a large unlabelled one. Both reduce the need for manual labelling.

Q: What is the difference between classification and regression?
A: Classification predicts a category, such as spam or not spam, and is judged with measures like accuracy and F1. Regression predicts a continuous number, such as a price, and is judged with mean squared error or R squared.

Q: What is overfitting? | how do you prevent overfitting | how to avoid overfitting
A: Overfitting is when a model learns the noise in the training data, so it does well in training but poorly on new data. We prevent it with more data, a simpler model, regularisation, dropout, early stopping and cross-validation.

Q: What is underfitting? | difference between overfitting and underfitting
A: Underfitting is when a model is too simple to capture the pattern, so it does badly on both training and test data. Overfitting does well only on training data. For underfitting we use a stronger model, better features or less regularisation.

Q: What is the bias variance tradeoff? | bias and variance
A: Bias is error from assumptions that are too simple, and variance is error from being too sensitive to the training data. Making a model more complex lowers bias but raises variance. The aim is the point where the total error is lowest.

Q: What is regularization? | L1 and L2 regularization | difference between L1 and L2 | lasso and ridge
A: Regularisation adds a penalty on the weights to reduce overfitting. L1, or lasso, uses absolute values and can make some weights exactly zero, so it selects features. L2, or ridge, uses squares and shrinks all weights smoothly.

Q: What is cross validation? | k fold cross validation
A: In k-fold cross-validation we split the data into k parts, train on k minus one and test on the remaining one, and repeat so each part is tested once. The average score is a more reliable estimate than a single split.

Q: Why do we split data into train validation and test sets? | difference between validation and test set
A: The training set fits the model, the validation set helps choose settings, and the test set gives a final unbiased score. If we tune on the test set, the result becomes too optimistic.

Q: What is data leakage?
A: Data leakage is when information from outside the training data, often from the test set or the future, gets into training. The model looks excellent but fails in practice. We avoid it by splitting first and fitting all preprocessing only on the training part.

Q: What is gradient descent? | how does gradient descent work | types of gradient descent
A: Gradient descent minimises a loss by repeatedly moving the parameters a small step opposite to the gradient. Batch uses all the data for each step, stochastic uses one sample, and mini-batch uses a small group, which is the usual choice.

Q: What is a loss function? | cost function | cross entropy | why cross entropy for classification
A: A loss function measures how wrong the prediction is. For regression we usually use mean squared error. For classification we use cross-entropy, which punishes confident wrong answers heavily and gives strong gradients with sigmoid or softmax.

Q: What is a confusion matrix?
A: A confusion matrix compares predicted and actual classes. It shows true positives, false positives, true negatives and false negatives. From it we calculate accuracy, precision, recall and F1.

Q: What are precision and recall? | difference between precision and recall
A: Precision is the share of predicted positives that are correct. Recall is the share of actual positives that we found. For spam filtering precision matters more, and for disease screening recall matters more, because missing a case is costly.

Q: What is F1 score? | why use F1 score
A: The F1 score is the harmonic mean of precision and recall: two times precision times recall, divided by their sum. It is useful when classes are imbalanced, because it is high only when both are high.

Q: What is accuracy? | why accuracy is not a good metric | when is accuracy misleading
A: Accuracy is correct predictions divided by all predictions. It misleads on imbalanced data: if 99 percent of cases are negative, always saying negative gives 99 percent accuracy but finds nothing.

Q: What is ROC curve and AUC? | what is AUC
A: The ROC curve plots the true positive rate against the false positive rate at every threshold. AUC is the area under it: one is perfect and 0.5 is random. It is the probability that a random positive is ranked above a random negative.

Q: How do you handle imbalanced data? | class imbalance | SMOTE
A: I would use a stratified split and metrics like F1 or precision-recall AUC. Then I would try class weights, oversampling such as SMOTE, or undersampling, and adjust the decision threshold. Resampling must be done only on the training data.

Q: What is linear regression? | assumptions of linear regression
A: Linear regression predicts a number as a weighted sum of the inputs, choosing weights that minimise the squared error. It assumes linearity, independent errors, constant error variance, normally distributed errors and little multicollinearity.

Q: What is logistic regression? | why is logistic regression called regression
A: Logistic regression is a classification method. It takes a linear combination of the inputs and passes it through a sigmoid to give a probability. It is called regression because it fits a linear model to the log-odds.

Q: What is the difference between linear and logistic regression?
A: Linear regression predicts a continuous value and minimises squared error. Logistic regression predicts a class probability through a sigmoid and minimises cross-entropy, also called log loss.

Q: What is a decision tree? | entropy and information gain | Gini index
A: A decision tree splits data with a series of simple questions. At each node it picks the split that most reduces impurity, measured by entropy or Gini. It is easy to explain but overfits easily, so we limit the depth or prune it.

Q: What is a random forest? | how does random forest work
A: A random forest trains many decision trees on random samples of the data and random subsets of features, then takes a vote or an average. Because the trees make different mistakes, the combination has lower variance and overfits less.

Q: What is the difference between bagging and boosting? | ensemble learning | what is boosting
A: Bagging trains models independently on random samples and averages them, which mainly reduces variance; random forest is an example. Boosting trains models one after another, each fixing earlier errors, which mainly reduces bias; XGBoost is an example.

Q: What is XGBoost? | gradient boosting
A: Gradient boosting adds trees one at a time, each fitted to the gradient of the loss, which for squared error is the residual. XGBoost is a fast version with built-in regularisation, second-order gradients and handling of missing values. It is excellent on tabular data.

Q: What is SVM? | support vector machine | kernel trick | what are support vectors
A: A support vector machine finds the boundary with the largest margin between classes. The closest points, called support vectors, define it. The kernel trick computes similarity in a higher-dimensional space without going there, so it can draw curved boundaries.

Q: What is KNN? | k nearest neighbours
A: K-nearest neighbours classifies a point by the majority class of its k closest points. It has no real training, but prediction is slow on large data and features must be scaled. A small k overfits and a large k underfits.

Q: What is Naive Bayes? | why is naive Bayes called naive
A: Naive Bayes classifies using Bayes' theorem. It is naive because it assumes features are independent given the class, which is rarely true. It is still fast and works well for text, such as spam filtering.

Q: What is k means clustering? | how to choose k | elbow method
A: K-means puts points into k groups by assigning each to the nearest centre and then moving the centres to the mean, until nothing changes. We choose k with the elbow method or silhouette score. It assumes round clusters of similar size and is sensitive to outliers.

Q: What is hierarchical clustering? | DBSCAN | density based clustering
A: Hierarchical clustering builds a tree of clusters by merging or splitting, so k is not needed at the start. DBSCAN groups dense regions, finds clusters of any shape and marks outliers as noise, but struggles when densities differ.

Q: What is PCA? | principal component analysis | how does PCA work
A: PCA reduces dimensions by finding new uncorrelated axes that keep the most variance. We centre the data, compute the covariance matrix, take its eigenvectors, and project onto those with the largest eigenvalues. We should scale the features first if their units differ.

Q: What is the difference between PCA and LDA? | linear discriminant analysis
A: PCA is unsupervised and keeps the directions with the most variance. LDA is supervised and finds directions that best separate the classes, giving at most the number of classes minus one.

Q: What is the curse of dimensionality? | dimensionality reduction | t-SNE
A: As the number of features grows, data becomes sparse and distances become less meaningful, so we need far more samples. We respond with feature selection or dimensionality reduction. PCA is linear, while t-SNE and UMAP are non-linear and mainly for visualisation.

Q: What is feature engineering? | feature selection | feature scaling | normalization vs standardization
A: Feature engineering creates useful inputs from raw data, and feature selection keeps the ones that matter. For scaling, normalisation maps values to zero to one, and standardisation gives zero mean and unit variance. Distance and gradient based models need scaling; trees do not.

Q: How do you handle missing values? | missing data | outliers
A: First I check why they are missing. Then I remove them if they are few, or fill them with the mean, median, mode or a model-based estimate, sometimes adding a flag. For outliers I check whether they are errors, and may cap, transform or use robust methods.

Q: What is one hot encoding? | label encoding | categorical data
A: One-hot encoding makes a separate zero-or-one column for each category, so no false order is implied. Label encoding gives each category a number, which suits ordered categories or tree models. With many categories, embeddings or target encoding work better.

Q: What is the difference between parameters and hyperparameters? | hyperparameter tuning | grid search
A: Parameters, such as weights, are learned from data. Hyperparameters, such as learning rate or tree depth, are set before training. We tune them on validation data with grid search, random search or Bayesian optimisation.

Q: What is the difference between generative and discriminative models?
A: Discriminative models learn the probability of the label given the input, or just the boundary, like logistic regression. Generative models learn how the data itself is produced, like naive Bayes or GANs, so they can also create new samples.

Q: What is Bayes theorem? | Bayes rule | conditional probability
A: Bayes' theorem says the probability of A given B equals the probability of B given A, times the probability of A, divided by the probability of B. It updates a prior belief with new evidence to give the posterior.

Q: What is maximum likelihood estimation? | MLE | MAP
A: Maximum likelihood picks the parameters that make the observed data most probable. MAP also multiplies by a prior, so it includes earlier belief. L2 regularisation is equivalent to MAP with a Gaussian prior.

Q: What is a p value? | hypothesis testing | type 1 and type 2 error
A: A p-value is the probability of getting a result at least this extreme if the null hypothesis were true. A type one error rejects a true null, and a type two error fails to reject a false one. A small p-value is not the probability that the null is true.

Q: What is the central limit theorem? | normal distribution
A: The central limit theorem says the mean of many independent samples is approximately normally distributed, whatever the original distribution, as long as its variance is finite. That is why confidence intervals and many tests work with large samples.

Q: What is the difference between correlation and covariance? | correlation vs causation
A: Covariance shows whether two variables move together, but depends on their units. Correlation rescales it to between minus one and one. Neither proves causation, because a third factor may drive both.

Q: What is conformal prediction? | uncertainty estimation
A: Conformal prediction wraps any model and gives a set or range that contains the true answer with a chosen probability, such as 90 percent. It uses a held-out calibration set and assumes the data are exchangeable. It makes uncertainty honest.

Q: How do you choose a machine learning algorithm? | steps in a machine learning project | machine learning pipeline
A: I define the problem and metric, clean and explore the data, and start with a simple baseline. Then I compare a few models with cross-validation, tune the best one and test it once on held-out data. The choice depends on data size, explainability and speed. After deployment I monitor it for drift.

Q: What is concept drift? | model monitoring | data drift
A: Data drift is when the inputs change after deployment, and concept drift is when the relationship between input and output changes. Both reduce performance over time. We track input statistics and live accuracy, and retrain when needed.

Q: How does a spam filter work? | how does a spam filter learn to separate spam from normal mail | spam detection using machine learning
A: A spam filter is a supervised classifier. It is trained on emails already labelled spam or normal, and turns each one into features such as words, links and sender details. It learns which features are more common in spam, then gives a new email a probability. Naive Bayes and logistic regression are common choices.

Q: Why do we need validation data when we have test data? | validation data versus test data | can we tune on test data
A: We use validation data to choose the model and its settings, so those choices slowly fit to it. The test data must stay untouched until the end, to give an honest estimate on new data. If we tuned on the test set, the result would look better than it really is.
