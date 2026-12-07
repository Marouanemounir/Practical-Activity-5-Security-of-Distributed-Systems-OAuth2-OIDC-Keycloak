package net.mounir.inventoryservice.web;

import net.mounir.inventoryservice.entities.Product;
import net.mounir.inventoryservice.repositories.ProductRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
public class ProductRestController {
    private final ProductRepository productRepository;

    public ProductRestController(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @GetMapping("/products")
    @PreAuthorize("hasAuthority('USER')")
    public List<Product> productList() {
        return productRepository.findAll();
    }

    @GetMapping("/products/{id}")
    @PreAuthorize("hasAuthority('USER')")
    public Product productById(@PathVariable String id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(String.format("Product %s not found", id)));
    }

    @PostMapping("/products")
    @PreAuthorize("hasAuthority('ADMIN')")
    public Product saveProduct(@RequestBody Product product) {
        product.setId(UUID.randomUUID().toString());
        return productRepository.save(product);
    }

    @DeleteMapping("/products/{id}")
    @PreAuthorize("hasAuthority('ADMIN')")
    public void deleteProduct(@PathVariable String id) {
        productRepository.deleteById(id);
    }

    // handy to check what Spring Security built from the JWT (authorities, name, claims)
    @GetMapping("/auth")
    public Authentication authentication(Authentication authentication) {
        return authentication;
    }
}
