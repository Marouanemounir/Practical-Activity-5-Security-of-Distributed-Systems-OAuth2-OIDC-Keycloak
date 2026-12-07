package net.mounir.orderservice.web;

import net.mounir.orderservice.entities.Order;
import net.mounir.orderservice.repositories.OrderRepository;
import net.mounir.orderservice.restclients.InventoryRestClient;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class OrderRestController {
    private final OrderRepository orderRepository;
    private final InventoryRestClient inventoryRestClient;

    public OrderRestController(OrderRepository orderRepository, InventoryRestClient inventoryRestClient) {
        this.orderRepository = orderRepository;
        this.inventoryRestClient = inventoryRestClient;
    }

    @GetMapping("/orders")
    @PreAuthorize("hasAuthority('USER')")
    public List<Order> findAllOrders() {
        return orderRepository.findAll();
    }

    @GetMapping("/orders/{id}")
    @PreAuthorize("hasAuthority('USER')")
    public Order findOrderById(@PathVariable String id) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(String.format("Order %s not found", id)));
        // the call to inventory-service is made on behalf of the connected user
        order.getProductItems().forEach(pi -> pi.setProduct(inventoryRestClient.findProductById(pi.getProductId())));
        return order;
    }
}
