# Linear algebra

Q: What is linear algebra? | why is linear algebra important in machine learning | use of linear algebra in AI
A: Linear algebra studies vectors, matrices and linear transformations. It matters in machine learning because data is stored as matrices, a neural network layer is a matrix multiplication plus a non-linearity, and methods like PCA, SVD and regression are linear algebra.

Q: What is a scalar, vector, matrix and tensor? | what is a tensor | what is a vector | what is a matrix
A: A scalar is a single number, a vector is an ordered list of numbers, and a matrix is a two-dimensional grid. A tensor generalises these to any number of dimensions. A colour image is a three-dimensional tensor of height, width and channels.

Q: What is a vector space? | subspace
A: A vector space is a set of vectors that is closed under addition and scalar multiplication and satisfies the usual rules, including having a zero vector. A subspace is a subset that is itself a vector space, such as a plane through the origin.

Q: What is linear independence? | linearly dependent vectors | linear combination
A: Vectors are linearly independent if none of them can be written as a combination of the others. Formally, the only combination that gives zero has all coefficients zero. Dependent vectors carry redundant information.

Q: What is a basis? | dimension of a vector space | span
A: The span of some vectors is everything you can build from their linear combinations. A basis is a linearly independent set that spans the whole space, and the number of vectors in it is the dimension.

Q: What is the rank of a matrix? | full rank matrix
A: The rank is the number of linearly independent rows, which always equals the number of independent columns. A matrix is full rank if the rank equals the smaller of its two dimensions. A square matrix is invertible exactly when it is full rank.

Q: What is the null space? | column space | kernel of a matrix | rank nullity theorem | four fundamental subspaces
A: The null space is all vectors x with A x equal to zero, and the column space is all possible outputs A x. The rank-nullity theorem says rank plus nullity equals the number of columns.

Q: What is a determinant? | geometric meaning of determinant | when is determinant zero
A: The determinant is a number that tells how a square matrix scales area or volume. A negative sign means the orientation is flipped. If it is zero, the matrix squashes space into a lower dimension, so it is singular and has no inverse.

Q: What is the inverse of a matrix? | when is a matrix invertible | singular matrix
A: The inverse of A is the matrix that gives the identity when multiplied by A. It exists only for square matrices with a non-zero determinant, meaning full rank. In practice we solve the linear system directly instead of computing the inverse, because it is faster and more stable.

Q: What are eigenvalues and eigenvectors? | what is an eigenvalue | what is an eigenvector
A: An eigenvector is a non-zero vector whose direction does not change when a matrix is applied; it is only scaled. The eigenvalue is that scale, so A v equals lambda v. We find eigenvalues by solving determinant of A minus lambda I equals zero.

Q: What are the uses of eigenvalues? | application of eigenvalues and eigenvectors in machine learning
A: In PCA the eigenvectors of the covariance matrix give the main directions and the eigenvalues give the variance along each. They are also used in Google's PageRank, spectral clustering, and in checking the stability of systems.

Q: What are the properties of eigenvalues? | trace and determinant eigenvalues
A: The sum of the eigenvalues equals the trace, and their product equals the determinant. A matrix is singular exactly when zero is an eigenvalue. Real symmetric matrices have real eigenvalues and orthogonal eigenvectors.

Q: What is eigendecomposition? | diagonalization | when is a matrix diagonalizable
A: Eigendecomposition writes A as P D P inverse, where the columns of P are eigenvectors and D holds the eigenvalues. An n by n matrix is diagonalisable when it has n independent eigenvectors. Having n distinct eigenvalues is enough, but not necessary.

Q: What is singular value decomposition? | SVD | explain SVD
A: SVD writes any matrix as U sigma V transpose. U and V have orthonormal columns, and sigma is diagonal with non-negative singular values. Geometrically it is a rotation, a scaling and another rotation. It is used for compression, PCA, recommendations and the pseudo-inverse.

Q: What is the difference between SVD and eigendecomposition? | SVD vs eigenvalue decomposition
A: Eigendecomposition works only for square, diagonalisable matrices, while SVD works for any matrix of any shape. The singular values of A are the square roots of the eigenvalues of A transpose A.

Q: How are PCA and SVD related? | relation between PCA and SVD
A: If we centre the data matrix X and take its SVD, the right singular vectors are the principal components. The variance along each is the squared singular value divided by n minus one. SVD is preferred because it avoids forming the covariance matrix and is more stable.

Q: What is a symmetric matrix? | spectral theorem
A: A symmetric matrix equals its own transpose. The spectral theorem says a real symmetric matrix has real eigenvalues and can be diagonalised by an orthogonal matrix. Covariance matrices are symmetric, which is why PCA works neatly.

Q: What is an orthogonal matrix? | orthonormal vectors | orthogonality
A: An orthogonal matrix has orthonormal columns, so its transpose is its inverse. It preserves lengths and angles, so it is a rotation or reflection, and its determinant is plus or minus one.

Q: What is a positive definite matrix? | positive semidefinite
A: A symmetric matrix A is positive definite if x transpose A x is greater than zero for every non-zero x, which means all eigenvalues are positive. Semidefinite allows zero. If the Hessian is positive definite at a critical point, that point is a local minimum. Covariance matrices are positive semidefinite.

Q: What is a dot product? | inner product | cosine similarity | geometric meaning of dot product
A: The dot product multiplies matching entries and adds them up. It equals the product of the lengths times the cosine of the angle, so zero means perpendicular. Cosine similarity divides by both lengths, so it compares direction only, which is ideal for embeddings.

Q: What is a cross product? | difference between dot product and cross product
A: The dot product gives a scalar that measures how aligned two vectors are. The cross product, defined in three dimensions, gives a vector perpendicular to both, with length equal to the area of the parallelogram they form.

Q: What is a norm? | L1 norm and L2 norm | types of norms
A: A norm measures the size of a vector. L1 is the sum of absolute values, L2 is the square root of the sum of squares, and L-infinity is the largest absolute value. For matrices, the Frobenius norm is the square root of the sum of all squared entries.

Q: What is a linear transformation? | linear map
A: A linear transformation preserves addition and scalar multiplication: T of a u plus b v equals a T of u plus b T of v. With a chosen basis, every one between finite-dimensional spaces is a matrix. Rotation and scaling are examples, but shifting is not linear.

Q: What is matrix multiplication? | is matrix multiplication commutative | properties of matrix multiplication
A: Each entry is the dot product of a row of the first matrix and a column of the second, so the inner dimensions must match. It is associative and distributive but not commutative. It represents applying one transformation after another.

Q: What is the transpose of a matrix? | transpose of a product
A: The transpose swaps rows and columns. The transpose of a product reverses the order, so A B transpose equals B transpose A transpose.

Q: What is the trace of a matrix?
A: The trace is the sum of the diagonal entries of a square matrix. It equals the sum of the eigenvalues, and trace of A B equals trace of B A.

Q: How do you solve a system of linear equations? | Gaussian elimination | A x equals b | consistent system
A: Write it as A x equals b and use Gaussian elimination to reach row echelon form, then back-substitute. A solution exists if the rank of A equals the rank of the augmented matrix. It is unique if that rank also equals the number of unknowns.

Q: What is LU decomposition? | LU factorization | QR decomposition | Cholesky decomposition
A: LU writes a matrix as lower times upper triangular, usually with row swaps, which makes repeated solving fast. QR gives an orthogonal matrix times an upper triangular one and suits least squares. Cholesky gives L times L transpose, and is about twice as fast as LU for positive definite matrices.

Q: What is least squares? | normal equation | linear regression using linear algebra
A: Least squares finds x that minimises the squared length of A x minus b. The solution satisfies the normal equation, A transpose A x equals A transpose b. Geometrically we project b onto the column space of A. QR or SVD is more stable in practice.

Q: What is the pseudo inverse? | Moore Penrose inverse
A: The Moore-Penrose pseudo-inverse extends the inverse to any matrix. It gives the least-squares solution when there is no exact one, and the shortest solution when there are many. It is computed from the SVD by inverting the non-zero singular values.

Q: What is Gram Schmidt? | Gram-Schmidt orthogonalization
A: Gram-Schmidt turns independent vectors into orthonormal ones. It takes each vector, subtracts its projections on the previous ones, and normalises the result. It is the idea behind QR decomposition.

Q: What is a projection? | projection matrix | orthogonal projection
A: The projection of a vector onto a subspace is the closest point in that subspace, and the leftover error is perpendicular to it. A projection matrix satisfies P squared equals P, and is symmetric if the projection is orthogonal.

Q: What is a covariance matrix?
A: A covariance matrix holds the variance of each feature on the diagonal and the covariances between pairs elsewhere. It is symmetric and positive semidefinite. Its eigenvectors are the principal components.

Q: What is a gradient, Jacobian and Hessian? | what is Jacobian | what is Hessian | gradient vector
A: The gradient is the vector of first derivatives of a scalar function and points in the direction of steepest increase. The Jacobian holds all first derivatives of a vector function. The Hessian holds the second derivatives and describes curvature.

Q: What is the condition number? | ill conditioned matrix
A: The condition number is the largest singular value divided by the smallest. If it is large, the matrix is ill-conditioned, so small input errors cause large output errors. Regularisation such as ridge improves it.

Q: What is low rank approximation? | matrix factorization | recommendation system matrix factorization
A: Low-rank approximation keeps only the largest singular values, and this is the best approximation for that rank in the Frobenius norm. Matrix factorisation for recommendations uses the same idea, writing the ratings matrix as user factors times item factors.

Q: What is the characteristic equation? | Cayley Hamilton theorem | characteristic polynomial
A: The characteristic equation is determinant of A minus lambda I equals zero, and its roots are the eigenvalues. The Cayley-Hamilton theorem says every square matrix satisfies its own characteristic equation, which helps compute inverses and powers.

Q: What are algebraic and geometric multiplicity?
A: Algebraic multiplicity is how many times an eigenvalue is a root of the characteristic polynomial. Geometric multiplicity is the number of independent eigenvectors for it. Geometric is never larger, and the matrix is diagonalisable when they are equal for every eigenvalue and the polynomial splits fully.

Q: Prove that eigenvalues of a symmetric matrix are real | why are eigenvalues of a symmetric matrix real
A: Take A v equals lambda v, and multiply on the left by the conjugate transpose of v. We get v star A v equals lambda times v star v. Because A is real and symmetric, v star A v equals its own conjugate, so it is real. And v star v is real and positive, so lambda must be real.

Q: Prove that eigenvectors of a symmetric matrix are orthogonal | eigenvectors of distinct eigenvalues orthogonal
A: Let A u equal lambda u and A v equal mu v, with lambda not equal to mu. Then lambda times u dot v equals A u dot v, which equals u dot A v by symmetry, which is mu times u dot v. So lambda minus mu, times u dot v, is zero, and therefore u dot v is zero.

Q: What are real life applications of eigenvectors? | where are eigenvectors used in real life | real life use of eigenvalues
A: Google's PageRank uses an eigenvector to rank web pages. PCA uses eigenvectors to reduce data, for example in face recognition. Engineers use eigenvalues to find the natural vibration frequencies of bridges and buildings, and they also appear in quantum mechanics.
