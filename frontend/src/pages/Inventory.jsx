import { useState } from "react";
import QueryBoundary from "../components/QueryBoundary";
import { useAddProduct, useInventory } from "../features/inventory/hooks";
import { getErrorMessage } from "../lib/errors";

export default function Inventory() {
  const products = useInventory();
  const addProductMutation = useAddProduct();
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productStock, setProductStock] = useState("");
  const [productCategory, setProductCategory] = useState("Vegetables");

  function addProduct(e) {
    e.preventDefault();
    if (!productName.trim() || !productPrice || !productStock) {
      alert("Please fill in all product details.");
      return;
    }

    addProductMutation.mutate(
      {
        name: productName.trim(),
        category: productCategory,
        price: Number(productPrice),
        stock: Number(productStock),
        unit: "unit",
      },
      {
        onSuccess: () => {
          setProductName("");
          setProductPrice("");
          setProductStock("");
        },
      },
    );
  }

  return (
    <section>
      <div className="section-heading">
        <div>
          <h2>Manage inventory</h2>
          <p>Add products that you are carrying today.</p>
        </div>
      </div>
      <form className="form-card inventory-form" onSubmit={addProduct}>
        <div className="form-title">＋ Add a product</div>
        <div className="form-grid">
          <div>
            <label htmlFor="product-name">Product name</label>
            <input
              id="product-name"
              placeholder="e.g. Fresh carrots"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="product-category">Category</label>
            <select id="product-category" value={productCategory} onChange={(e) => setProductCategory(e.target.value)}>
              <option>Vegetables</option>
              <option>Fruits</option>
              <option>Snacks</option>
              <option>Groceries</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="product-price">Price (₹)</label>
            <input
              id="product-price"
              type="number"
              min="0"
              placeholder="Price"
              value={productPrice}
              onChange={(e) => setProductPrice(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="product-stock">Stock quantity</label>
            <input
              id="product-stock"
              type="number"
              min="0"
              placeholder="Quantity"
              value={productStock}
              onChange={(e) => setProductStock(e.target.value)}
            />
          </div>
        </div>
        {addProductMutation.isError && (
          <p className="auth-error" role="alert">
            {getErrorMessage(addProductMutation.error)}
          </p>
        )}
        <button className="primary-button" type="submit" disabled={addProductMutation.isPending}>
          Add to inventory +
        </button>
      </form>
      <QueryBoundary queries={[products]}>
        <div className="table-card">
          <div className="table-heading">
            <h3>Your products</h3>
            <span>{products.data.length} items</span>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">PRODUCT</th>
                  <th scope="col">CATEGORY</th>
                  <th scope="col">PRICE</th>
                  <th scope="col">STOCK</th>
                </tr>
              </thead>
              <tbody>
                {products.data.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                    </td>
                    <td>{p.category}</td>
                    <td>
                      ₹{p.price}/{p.unit}
                    </td>
                    <td>
                      <span className="stock-pill">{p.stock} available</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </QueryBoundary>
    </section>
  );
}
