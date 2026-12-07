package net.mounir.orderservice.restclients;

import net.mounir.orderservice.model.Product;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

@FeignClient(name = "inventory-service", url = "${inventory.service.url}")
public interface InventoryRestClient {
    @GetMapping("/products/{id}")
    Product findProductById(@PathVariable String id);

    @GetMapping("/products")
    List<Product> getAllProducts();
}
